import type { FastifyInstance } from 'fastify';
import jwt from '@fastify/jwt';
import type { Config } from '../config';
import { unauthorized } from '../shared/errors';

export async function registerAuth(app: FastifyInstance, config: Config): Promise<void> {
  await app.register(jwt, {
    secret: config.JWT_SECRET,
    sign: { expiresIn: config.JWT_EXPIRES_IN },
  });
  app.decorate('authenticate', async (request) => {
    try {
      await request.jwtVerify();
    } catch {
      throw unauthorized('Missing or invalid token');
    }
  });
}

/** Rate limit for credential endpoints, to slow down password guessing. */
export const AUTH_RATE_LIMIT = { max: 10, timeWindow: '1 minute' } as const;
