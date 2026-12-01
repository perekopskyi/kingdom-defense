import { describe, expect, it, vi } from 'vitest';
import { ApiClient, ApiError } from './client';

const user = {
  id: '6f1c2c3e-1b1a-4c55-9a3f-5d7b6c1e2f30',
  email: 'a@example.test',
  username: 'alice',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function respond(status: number, body: unknown) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

describe('ApiClient', () => {
  it('sends the bearer token and validates the response', async () => {
    const fetchImpl = respond(200, user);
    const client = new ApiClient(() => 'tok', '/api', fetchImpl);
    await expect(client.me()).resolves.toEqual(user);
    const [url, init] = fetchImpl.mock.calls[0]! as unknown as [string, RequestInit];
    expect(url).toBe('/api/auth/me');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok');
  });

  it('turns API errors into ApiError with the server code', async () => {
    const client = new ApiClient(
      () => null,
      '/api',
      respond(409, { error: 'email_taken', message: 'Taken' }),
    );
    await expect(
      client.register({ email: 'a@example.test', password: 'long enough', username: 'alice' }),
    ).rejects.toMatchObject({ status: 409, code: 'email_taken', message: 'Taken' });
  });

  it('reports network failures distinctly', async () => {
    const client = new ApiClient(
      () => null,
      '/api',
      vi.fn(async () => Promise.reject(new TypeError('offline'))),
    );
    const error = await client.leaderboard().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).isNetworkError).toBe(true);
  });

  it('rejects responses that break the contract', async () => {
    const client = new ApiClient(
      () => null,
      '/api',
      respond(200, { entries: [{ rank: 'first' }] }),
    );
    await expect(client.leaderboard()).rejects.toThrow();
  });
});
