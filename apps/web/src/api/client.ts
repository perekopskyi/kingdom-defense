import type { z } from 'zod';
import {
  authResponseSchema,
  gameSessionSchema,
  leaderboardResponseSchema,
  playerStatisticsSchema,
  publicUserSchema,
  type CompleteSessionBody,
  type LoginBody,
  type RegisterBody,
} from '@kd/shared';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** True when the server could not be reached at all. */
  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

type TokenSource = () => string | null;

/**
 * Typed client for the Kingdom Defense API. Every response is validated against the shared
 * zod schema, so a contract mismatch fails loudly instead of corrupting UI state.
 */
export class ApiClient {
  constructor(
    private readonly getToken: TokenSource,
    private readonly baseUrl = '/api',
    private readonly fetchImpl: typeof fetch = (...args) => fetch(...args),
  ) {}

  register(body: RegisterBody) {
    return this.request('POST', '/auth/register', authResponseSchema, body);
  }

  login(body: LoginBody) {
    return this.request('POST', '/auth/login', authResponseSchema, body);
  }

  me() {
    return this.request('GET', '/auth/me', publicUserSchema);
  }

  createSession() {
    return this.request('POST', '/games/sessions', gameSessionSchema, {});
  }

  completeSession(id: string, body: CompleteSessionBody) {
    return this.request(
      'POST',
      `/games/sessions/${encodeURIComponent(id)}/complete`,
      gameSessionSchema,
      body,
    );
  }

  leaderboard(limit = 10) {
    return this.request('GET', `/leaderboard?limit=${limit}`, leaderboardResponseSchema);
  }

  statistics() {
    return this.request('GET', '/players/me/statistics', playerStatisticsSchema);
  }

  private async request<S extends z.ZodType>(
    method: 'GET' | 'POST' | 'PATCH',
    path: string,
    schema: S,
    body?: unknown,
  ): Promise<z.infer<S>> {
    const headers: Record<string, string> = {};
    const token = this.getToken();
    if (token) headers.authorization = `Bearer ${token}`;
    if (body !== undefined) headers['content-type'] = 'application/json';

    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers,
        ...(body !== undefined && { body: JSON.stringify(body) }),
      });
    } catch {
      throw new ApiError(0, 'network_error', 'Cannot reach the server');
    }

    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const error = json as { error?: string; message?: string } | null;
      throw new ApiError(
        response.status,
        error?.error ?? 'http_error',
        error?.message ?? `Request failed (${response.status})`,
      );
    }
    return schema.parse(json);
  }
}
