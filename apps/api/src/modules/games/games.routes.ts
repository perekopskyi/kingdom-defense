import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  apiErrorSchema,
  completeSessionBodySchema,
  createSessionBodySchema,
  gameSessionSchema,
  sessionIdParamsSchema,
} from '@kd/shared';
import { GamesService } from './games.service';

export const gamesRoutes: FastifyPluginAsyncZod = async (app) => {
  const games = new GamesService(app.db, app.clock);
  app.addHook('onRequest', app.authenticate);

  app.post(
    '/sessions',
    { schema: { body: createSessionBodySchema, response: { 201: gameSessionSchema } } },
    async (request, reply) =>
      reply.status(201).send(await games.create(request.user.sub, request.body)),
  );

  app.get(
    '/sessions/:id',
    {
      schema: {
        params: sessionIdParamsSchema,
        response: { 200: gameSessionSchema, 404: apiErrorSchema },
      },
    },
    (request) => games.get(request.user.sub, request.params.id),
  );

  app.post(
    '/sessions/:id/complete',
    {
      schema: {
        params: sessionIdParamsSchema,
        body: completeSessionBodySchema,
        response: {
          200: gameSessionSchema,
          404: apiErrorSchema,
          409: apiErrorSchema,
          422: apiErrorSchema,
        },
      },
    },
    (request) => games.complete(request.user.sub, request.params.id, request.body),
  );
};
