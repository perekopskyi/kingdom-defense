import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, registerUser, type TestContext } from '../../testing/testApp';

let ctx: TestContext;
beforeAll(async () => {
  ctx = await createTestApp();
});
afterAll(() => ctx.close());

describe('POST /api/auth/register', () => {
  it('creates an account and returns a token', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { email: 'Knight@Example.TEST', password: 'long enough pw', username: 'Sir_Knight' },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.token).toEqual(expect.any(String));
    expect(body.user).toMatchObject({ email: 'knight@example.test', username: 'Sir_Knight' });
    expect(body.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a taken email and a username differing only in case', async () => {
    const { body } = await registerUser(ctx.app);
    const sameEmail = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { ...body, username: 'someone_else' },
    });
    expect(sameEmail.statusCode).toBe(409);
    expect(sameEmail.json().error).toBe('email_taken');

    const sameName = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { ...body, email: 'other@example.test', username: body.username.toUpperCase() },
    });
    expect(sameName.statusCode).toBe(409);
    expect(sameName.json().error).toBe('username_taken');
  });

  it.each([
    [{ email: 'not-an-email', password: 'long enough pw', username: 'valid_name' }],
    [{ email: 'a@example.test', password: 'short', username: 'valid_name' }],
    [{ email: 'a@example.test', password: 'long enough pw', username: 'no spaces!' }],
    [{ email: 'a@example.test', password: 'long enough pw' }],
  ])('rejects invalid input %o', async (payload) => {
    const res = await ctx.app.inject({ method: 'POST', url: '/api/auth/register', payload });
    expect(res.statusCode).toBe(400);
    expect(res.json().error).toBe('validation_error');
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token for valid credentials, case-insensitive email', async () => {
    const { body } = await registerUser(ctx.app);
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: body.email.toUpperCase(), password: body.password },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().user.username).toBe(body.username);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const { body } = await registerUser(ctx.app);
    const wrongPassword = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: body.email, password: 'wrong password!' },
    });
    const unknownEmail = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'nobody@example.test', password: 'whatever123' },
    });
    expect(wrongPassword.statusCode).toBe(401);
    expect(unknownEmail.statusCode).toBe(401);
    expect(wrongPassword.json()).toEqual(unknownEmail.json());
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user for a valid token', async () => {
    const { auth, user } = await registerUser(ctx.app);
    const res = await ctx.app.inject({ method: 'GET', url: '/api/auth/me', headers: auth });
    expect(res.statusCode).toBe(200);
    expect(res.json().id).toBe(user.id);
  });

  it.each([undefined, 'Bearer nonsense', 'Basic abc'])('rejects auth header %s', async (header) => {
    const res = await ctx.app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: header ? { authorization: header } : {},
    });
    expect(res.statusCode).toBe(401);
    expect(res.json().error).toBe('unauthorized');
  });
});

describe('infrastructure', () => {
  it('reports health and returns JSON 404s', async () => {
    expect((await ctx.app.inject({ method: 'GET', url: '/api/health' })).json()).toEqual({
      status: 'ok',
    });
    const missing = await ctx.app.inject({ method: 'GET', url: '/api/nope' });
    expect(missing.statusCode).toBe(404);
    expect(missing.json().error).toBe('not_found');
  });

  it('rate-limits login attempts when enabled', async () => {
    const limited = await createTestApp({ RATE_LIMIT_ENABLED: 'true' });
    try {
      const attempt = () =>
        limited.app.inject({
          method: 'POST',
          url: '/api/auth/login',
          payload: { email: 'x@example.test', password: 'whatever123' },
        });
      for (let i = 0; i < 10; i++) expect((await attempt()).statusCode).toBe(401);
      const blocked = await attempt();
      expect(blocked.statusCode).toBe(429);
      expect(blocked.json().error).toBe('rate_limited');
    } finally {
      await limited.close();
    }
  });
});
