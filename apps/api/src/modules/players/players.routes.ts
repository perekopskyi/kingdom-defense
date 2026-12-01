import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { apiErrorSchema, publicUserSchema, updatePlayerBodySchema } from '@kd/shared';
import { PlayersService } from './players.service';

export const playersRoutes: FastifyPluginAsyncZod = async (app) => {
  const players = new PlayersService(app.db);
  app.addHook('onRequest', app.authenticate);

  app.get('/me', { schema: { response: { 200: publicUserSchema } } }, (request) =>
    players.getProfile(request.user.sub),
  );

  app.patch(
    '/me',
    {
      schema: {
        body: updatePlayerBodySchema,
        response: { 200: publicUserSchema, 409: apiErrorSchema },
      },
    },
    (request) => players.updateProfile(request.user.sub, request.body),
  );
};
