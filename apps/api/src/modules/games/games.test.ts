import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { MAX_BASE_HEALTH, TOTAL_WAVES, calculateScore } from '@kd/shared';
import { createTestApp, registerUser, type TestContext } from '../../testing/testApp';
import { gameProgress } from '../../database/schema';

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(() => ctx.close());

const victory = {
  result: 'victory',
  wavesCompleted: TOTAL_WAVES,
  enemiesKilled: 180,
  baseHealth: 15,
} as const;
const defeat = { result: 'defeat', wavesCompleted: 3, enemiesKilled: 40, baseHealth: 0 } as const;

async function startSession(auth: Record<string, string>) {
  const res = await ctx.app.inject({
    method: 'POST',
    url: '/api/games/sessions',
    headers: auth,
    payload: {},
  });
  expect(res.statusCode).toBe(201);
  return res.json() as { id: string; status: string; mapId: string };
}

function complete(auth: Record<string, string>, id: string, payload: object) {
  return ctx.app.inject({
    method: 'POST',
    url: `/api/games/sessions/${id}/complete`,
    headers: auth,
    payload,
  });
}

describe('game sessions', () => {
  it('starts an active session on the default map', async () => {
    const { auth } = await registerUser(ctx.app);
    const session = await startSession(auth);
    expect(session).toMatchObject({ status: 'active', mapId: 'meadow' });
  });

  it('rejects unknown maps', async () => {
    const { auth } = await registerUser(ctx.app);
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/games/sessions',
      headers: auth,
      payload: { mapId: 'moon' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('abandons the previous active session when a new one starts', async () => {
    const { auth } = await registerUser(ctx.app);
    const first = await startSession(auth);
    await startSession(auth);
    const res = await ctx.app.inject({
      method: 'GET',
      url: `/api/games/sessions/${first.id}`,
      headers: auth,
    });
    expect(res.json().status).toBe('abandoned');
  });

  it('hides other players’ sessions', async () => {
    const owner = await registerUser(ctx.app);
    const intruder = await registerUser(ctx.app);
    const session = await startSession(owner.auth);

    const read = await ctx.app.inject({
      method: 'GET',
      url: `/api/games/sessions/${session.id}`,
      headers: intruder.auth,
    });
    expect(read.statusCode).toBe(404);

    ctx.clock.advance(3600);
    expect((await complete(intruder.auth, session.id, victory)).statusCode).toBe(404);
  });

  it('validates the session id format and requires authentication', async () => {
    const { auth } = await registerUser(ctx.app);
    const bad = await ctx.app.inject({
      method: 'GET',
      url: '/api/games/sessions/123',
      headers: auth,
    });
    expect(bad.statusCode).toBe(400);
    const anon = await ctx.app.inject({ method: 'POST', url: '/api/games/sessions', payload: {} });
    expect(anon.statusCode).toBe(401);
  });
});

describe('completing a session', () => {
  it('records a victory with a server-computed score, statistics and progress', async () => {
    const { auth, user } = await registerUser(ctx.app);
    const session = await startSession(auth);
    ctx.clock.advance(600);

    const res = await complete(auth, session.id, { ...victory, score: 999_999 });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      status: 'won',
      currentWave: TOTAL_WAVES,
      score: calculateScore(victory),
      completedAt: ctx.clock.now.toISOString(),
    });

    const stats = await ctx.app.inject({
      method: 'GET',
      url: '/api/players/me/statistics',
      headers: auth,
    });
    expect(stats.json()).toEqual({
      gamesPlayed: 1,
      gamesWon: 1,
      gamesLost: 0,
      highestWave: TOTAL_WAVES,
      totalScore: calculateScore(victory),
    });

    const [progress] = await ctx.db
      .select()
      .from(gameProgress)
      .where(eq(gameProgress.userId, user.id));
    expect(progress?.unlockedLevel).toBe(2);
  });

  it('accumulates statistics across games', async () => {
    const { auth } = await registerUser(ctx.app);
    for (const outcome of [defeat, { ...defeat, wavesCompleted: 6, enemiesKilled: 90 }]) {
      const session = await startSession(auth);
      ctx.clock.advance(600);
      expect((await complete(auth, session.id, outcome)).statusCode).toBe(200);
    }
    const stats = await ctx.app.inject({
      method: 'GET',
      url: '/api/players/me/statistics',
      headers: auth,
    });
    expect(stats.json()).toMatchObject({
      gamesPlayed: 2,
      gamesWon: 0,
      gamesLost: 2,
      highestWave: 6,
    });
  });

  it('accepts a result only once', async () => {
    const { auth } = await registerUser(ctx.app);
    const session = await startSession(auth);
    ctx.clock.advance(600);
    expect((await complete(auth, session.id, defeat)).statusCode).toBe(200);
    const again = await complete(auth, session.id, defeat);
    expect(again.statusCode).toBe(409);
    expect(again.json().error).toBe('session_not_active');
  });

  it('refuses to complete an abandoned session', async () => {
    const { auth } = await registerUser(ctx.app);
    const first = await startSession(auth);
    await startSession(auth);
    ctx.clock.advance(600);
    expect((await complete(auth, first.id, defeat)).statusCode).toBe(409);
  });

  it.each([
    ['victory without all waves', { ...victory, wavesCompleted: 7 }],
    ['victory with a fallen base', { ...victory, baseHealth: 0 }],
    ['defeat with base health left', { ...defeat, baseHealth: 5 }],
    ['more kills than enemies spawned', { ...defeat, wavesCompleted: 0, enemiesKilled: 50 }],
  ])('rejects an inconsistent outcome: %s', async (_label, outcome) => {
    const { auth } = await registerUser(ctx.app);
    const session = await startSession(auth);
    ctx.clock.advance(3600);
    const res = await complete(auth, session.id, outcome);
    expect(res.statusCode).toBe(422);
    expect(res.json().error).toBe('invalid_outcome');
  });

  it('rejects values outside the schema bounds', async () => {
    const { auth } = await registerUser(ctx.app);
    const session = await startSession(auth);
    ctx.clock.advance(3600);
    const res = await complete(auth, session.id, { ...victory, baseHealth: MAX_BASE_HEALTH + 1 });
    expect(res.statusCode).toBe(400);
  });

  it('rejects results submitted faster than the waves could be played', async () => {
    const { auth } = await registerUser(ctx.app);
    const session = await startSession(auth);
    ctx.clock.advance(5);
    const res = await complete(auth, session.id, victory);
    expect(res.statusCode).toBe(422);
    expect(res.json().error).toBe('implausible_duration');
  });
});
