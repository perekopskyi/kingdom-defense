import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { TOTAL_WAVES, calculateScore } from '@kd/shared';
import { createTestApp, registerUser, type TestContext } from '../../testing/testApp';

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(() => ctx.close());

async function play(auth: Record<string, string>, outcome: object) {
  const session = await ctx.app.inject({
    method: 'POST',
    url: '/api/games/sessions',
    headers: auth,
    payload: {},
  });
  ctx.clock.advance(600);
  const res = await ctx.app.inject({
    method: 'POST',
    url: `/api/games/sessions/${session.json().id}/complete`,
    headers: auth,
    payload: outcome,
  });
  expect(res.statusCode).toBe(200);
}

const defeatAt = (wavesCompleted: number) => ({
  result: 'defeat',
  wavesCompleted,
  enemiesKilled: 0,
  baseHealth: 0,
});

describe('GET /api/leaderboard', () => {
  it('ranks each player by their best finished game', async () => {
    const alice = await registerUser(ctx.app, { username: 'alice' });
    const bob = await registerUser(ctx.app, { username: 'bob' });
    const carol = await registerUser(ctx.app, { username: 'carol' });

    await play(alice.auth, defeatAt(2));
    await play(alice.auth, defeatAt(5));
    await play(bob.auth, {
      result: 'victory',
      wavesCompleted: TOTAL_WAVES,
      enemiesKilled: 100,
      baseHealth: 10,
    });
    await play(carol.auth, defeatAt(5)); // ties alice, but later
    // An unfinished session never appears.
    await ctx.app.inject({
      method: 'POST',
      url: '/api/games/sessions',
      headers: carol.auth,
      payload: {},
    });

    const res = await ctx.app.inject({ method: 'GET', url: '/api/leaderboard' });
    expect(res.statusCode).toBe(200);
    const { entries } = res.json() as {
      entries: { rank: number; username: string; score: number }[];
    };

    expect(entries.map((e) => e.username)).toEqual(['bob', 'alice', 'carol']);
    expect(entries.map((e) => e.rank)).toEqual([1, 2, 3]);
    expect(entries[1]!.score).toBe(calculateScore({ ...defeatAt(5), result: 'defeat' }));
  });

  it('honours the limit and validates it', async () => {
    const limited = await ctx.app.inject({ method: 'GET', url: '/api/leaderboard?limit=1' });
    expect(limited.json().entries).toHaveLength(1);
    const invalid = await ctx.app.inject({ method: 'GET', url: '/api/leaderboard?limit=1000' });
    expect(invalid.statusCode).toBe(400);
  });
});
