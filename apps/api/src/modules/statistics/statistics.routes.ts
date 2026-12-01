import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { playerStatisticsSchema } from '@kd/shared';
import { StatisticsService } from './statistics.service';

export const statisticsRoutes: FastifyPluginAsyncZod = async (app) => {
  const statistics = new StatisticsService(app.db);

  app.get(
    '/me/statistics',
    { onRequest: app.authenticate, schema: { response: { 200: playerStatisticsSchema } } },
    (request) => statistics.forUser(request.user.sub),
  );
};
