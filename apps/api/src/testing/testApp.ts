import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app';
import { loadConfig } from '../config';
import { MIGRATIONS_FOLDER, type Database } from '../database/client';
import * as schema from '../database/schema';

export interface TestClock {
  now: Date;
  advance(seconds: number): void;
}

export interface TestContext {
  app: FastifyInstance;
  db: Database;
  clock: TestClock;
  close(): Promise<void>;
}

/** A real Postgres (PGlite, in-process) with migrations applied, and an app wired to it. */
export async function createTestApp(env: Record<string, string> = {}): Promise<TestContext> {
  const client = new PGlite();
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });

  const clock: TestClock = {
    now: new Date('2026-01-01T12:00:00Z'),
    advance(seconds) {
      this.now = new Date(this.now.getTime() + seconds * 1000);
    },
  };
  const config = loadConfig({
    NODE_ENV: 'test',
    DATABASE_URL: 'pglite://memory',
    JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
    RATE_LIMIT_ENABLED: 'false',
    ...env,
  });
  const app = await buildApp({ config, db: db as unknown as Database, clock: () => clock.now });
  await app.ready();

  return {
    app,
    db: db as unknown as Database,
    clock,
    async close() {
      await app.close();
      await client.close();
    },
  };
}

let counter = 0;

/** Registers a fresh user and returns its token and profile. */
export async function registerUser(
  app: FastifyInstance,
  overrides: Partial<Record<string, string>> = {},
) {
  counter += 1;
  const body = {
    email: `player${counter}@example.test`,
    password: 'correct horse battery',
    username: `player_${counter}`,
    ...overrides,
  };
  const response = await app.inject({ method: 'POST', url: '/api/auth/register', payload: body });
  if (response.statusCode !== 201) throw new Error(`register failed: ${response.body}`);
  const json = response.json() as { token: string; user: { id: string; username: string } };
  return { ...json, body, auth: { authorization: `Bearer ${json.token}` } };
}
