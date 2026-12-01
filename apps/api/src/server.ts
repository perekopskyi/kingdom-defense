import { loadConfig } from './config';
import { connectDatabase, runMigrations } from './database/client';
import { buildApp } from './app';

const config = loadConfig();
await runMigrations(config.DATABASE_URL);
const { db, close } = connectDatabase(config.DATABASE_URL);
const app = await buildApp({ config, db });

const shutdown = async (signal: string) => {
  app.log.info({ signal }, 'Shutting down');
  await app.close();
  await close();
  process.exit(0);
};
process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

await app.listen({ host: config.HOST, port: config.PORT });
