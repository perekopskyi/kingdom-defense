import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, registerUser, type TestContext } from '../../testing/testApp';

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(() => ctx.close());

describe('/api/players/me', () => {
  it('returns and updates the profile', async () => {
    const { auth, user } = await registerUser(ctx.app);
    const profile = await ctx.app.inject({ method: 'GET', url: '/api/players/me', headers: auth });
    expect(profile.json()).toMatchObject({ id: user.id, username: user.username });

    const patched = await ctx.app.inject({
      method: 'PATCH',
      url: '/api/players/me',
      headers: auth,
      payload: { username: 'New_Name' },
    });
    expect(patched.statusCode).toBe(200);
    expect(patched.json().username).toBe('New_Name');
  });

  it('allows keeping your own name in another case but not taking someone else’s', async () => {
    const first = await registerUser(ctx.app);
    const second = await registerUser(ctx.app);

    const own = await ctx.app.inject({
      method: 'PATCH',
      url: '/api/players/me',
      headers: first.auth,
      payload: { username: first.user.username.toUpperCase() },
    });
    expect(own.statusCode).toBe(200);

    const taken = await ctx.app.inject({
      method: 'PATCH',
      url: '/api/players/me',
      headers: second.auth,
      payload: { username: first.user.username },
    });
    expect(taken.statusCode).toBe(409);
  });

  it('rejects an empty update and requires authentication', async () => {
    const { auth } = await registerUser(ctx.app);
    const empty = await ctx.app.inject({
      method: 'PATCH',
      url: '/api/players/me',
      headers: auth,
      payload: {},
    });
    expect(empty.statusCode).toBe(400);
    expect((await ctx.app.inject({ method: 'GET', url: '/api/players/me' })).statusCode).toBe(401);
  });
});
