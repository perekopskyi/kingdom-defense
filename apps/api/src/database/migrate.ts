import { loadConfig } from '../config';
import { runMigrations } from './client';

const config = loadConfig();
await runMigrations(config.DATABASE_URL);
console.log('Migrations applied');
