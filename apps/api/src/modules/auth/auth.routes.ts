import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  apiErrorSchema,
  authResponseSchema,
  loginBodySchema,
  publicUserSchema,
  registerBodySchema,
} from '@kd/shared';
import { AUTH_RATE_LIMIT } from '../../plugins/auth';
import { unauthorized } from '../../shared/errors';
import { AuthService } from './auth.service';

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  const auth = new AuthService(app.db);
  const sign = (userId: string) => app.jwt.sign({ sub: userId });

  app.post(
    '/register',
    {
      config: { rateLimit: AUTH_RATE_LIMIT },
      schema: {
        body: registerBodySchema,
        response: { 201: authResponseSchema, 409: apiErrorSchema },
      },
    },
    async (request, reply) => {
      const user = await auth.register(request.body);
      return reply.status(201).send({ token: sign(user.id), user });
    },
  );

  app.post(
    '/login',
    {
      config: { rateLimit: AUTH_RATE_LIMIT },
      schema: { body: loginBodySchema, response: { 200: authResponseSchema, 401: apiErrorSchema } },
    },
    async (request) => {
      const user = await auth.login(request.body);
      return { token: sign(user.id), user };
    },
  );

  app.get(
    '/me',
    { onRequest: app.authenticate, schema: { response: { 200: publicUserSchema } } },
    async (request) => {
      const user = await auth.findById(request.user.sub);
      if (!user) throw unauthorized('Account no longer exists');
      return user;
    },
  );
};
