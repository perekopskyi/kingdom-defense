import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { leaderboardQuerySchema, leaderboardResponseSchema } from '@kd/shared';
import { LeaderboardService } from './leaderboard.service';

export const leaderboardRoutes: FastifyPluginAsyncZod = async (app) => {
  const leaderboard = new LeaderboardService(app.db);

  app.get(
    '/',
    {
      schema: { querystring: leaderboardQuerySchema, response: { 200: leaderboardResponseSchema } },
    },
    async (request) => ({ entries: await leaderboard.top(request.query.limit) }),
  );
};
