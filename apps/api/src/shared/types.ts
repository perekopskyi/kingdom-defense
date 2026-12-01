import type { Database } from '../database/client';

/** Injectable clock so time-dependent rules (session duration) are testable. */
export type Clock = () => Date;

export const systemClock: Clock = () => new Date();

declare module 'fastify' {
  interface FastifyInstance {
    db: Database;
    clock: Clock;
    /** preHandler that rejects requests without a valid bearer token. */
    authenticate: (request: FastifyRequest) => Promise<void>;
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: { sub: string };
    user: { sub: string };
  }
}
