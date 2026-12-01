import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: varchar('email', { length: 254 }).notNull(),
    passwordHash: text('password_hash').notNull(),
    username: varchar('username', { length: 20 }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('users_email_idx').on(t.email),
    // Usernames are unique regardless of case: "Knight" and "knight" are the same player.
    uniqueIndex('users_username_lower_idx').on(sql`lower(${t.username})`),
  ],
);

export const sessionStatus = pgEnum('session_status', ['active', 'won', 'lost', 'abandoned']);

export const gameSessions = pgTable(
  'game_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    mapId: varchar('map_id', { length: 64 }).notNull(),
    status: sessionStatus('status').notNull().default('active'),
    currentWave: integer('current_wave').notNull().default(0),
    score: integer('score').notNull().default(0),
    enemiesKilled: integer('enemies_killed').notNull().default(0),
    baseHealth: integer('base_health'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (t) => [
    index('game_sessions_user_idx').on(t.userId, t.status),
    index('game_sessions_score_idx').on(t.status, t.score),
  ],
);

export const playerStatistics = pgTable('player_statistics', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'cascade' }),
  gamesPlayed: integer('games_played').notNull().default(0),
  gamesWon: integer('games_won').notNull().default(0),
  gamesLost: integer('games_lost').notNull().default(0),
  highestWave: integer('highest_wave').notNull().default(0),
  totalScore: integer('total_score').notNull().default(0),
});

export const gameProgress = pgTable(
  'game_progress',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    mapId: varchar('map_id', { length: 64 }).notNull(),
    unlockedLevel: integer('unlocked_level').notNull().default(1),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('game_progress_user_map_idx').on(t.userId, t.mapId)],
);
