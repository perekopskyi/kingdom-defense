import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import {
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import type { Config } from './config';
import type { Database } from './database/client';
import { registerErrorHandler } from './plugins/errorHandler';
import { registerAuth } from './plugins/auth';
import { systemClock, type Clock } from './shared/types';
import { authRoutes } from './modules/auth/auth.routes';
import { playersRoutes } from './modules/players/players.routes';
import { statisticsRoutes } from './modules/statistics/statistics.routes';
import { gamesRoutes } from './modules/games/games.routes';
import { leaderboardRoutes } from './modules/leaderboard/leaderboard.routes';

export interface AppDeps {
  config: Config;
  db: Database;
  clock?: Clock;
}

/** Builds the API without listening, so tests can drive it with `app.inject`. */
export async function buildApp({
  config,
  db,
  clock = systemClock,
}: AppDeps): Promise<FastifyInstance> {
  const app = Fastify({
    logger: config.NODE_ENV === 'test' ? false : { level: config.LOG_LEVEL },
    trustProxy: config.NODE_ENV === 'production',
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.decorate('db', db);
  app.decorate('clock', clock);
  registerErrorHandler(app);

  const origins = config.CORS_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  await app.register(cors, { origin: origins.length > 0 ? origins : false });
  if (config.RATE_LIMIT_ENABLED) await app.register(rateLimit, { global: false });
  await registerAuth(app, config);

  app.get('/api/health', async () => ({ status: 'ok' }));
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(playersRoutes, { prefix: '/api/players' });
  await app.register(statisticsRoutes, { prefix: '/api/players' });
  await app.register(gamesRoutes, { prefix: '/api/games' });
  await app.register(leaderboardRoutes, { prefix: '/api/leaderboard' });

  return app;
}
