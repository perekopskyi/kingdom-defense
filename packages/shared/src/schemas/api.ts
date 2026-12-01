import { z } from 'zod';
import {
  DEFAULT_MAP_ID,
  MAP_IDS,
  MAX_BASE_HEALTH,
  TOTAL_ENEMIES,
  TOTAL_WAVES,
} from '../constants/game';

/** Request and response contracts shared by the API and the web client. */

export const usernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(20)
  .regex(/^[a-zA-Z0-9_]+$/, 'Letters, digits and underscores only');

export const emailSchema = z.email().trim().toLowerCase().max(254);
export const passwordSchema = z.string().min(8).max(128);

export const registerBodySchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  username: usernameSchema,
});
export type RegisterBody = z.infer<typeof registerBodySchema>;

export const loginBodySchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
export type LoginBody = z.infer<typeof loginBodySchema>;

export const publicUserSchema = z.object({
  id: z.uuid(),
  email: z.string(),
  username: z.string(),
  createdAt: z.iso.datetime(),
});
export type PublicUser = z.infer<typeof publicUserSchema>;

export const authResponseSchema = z.object({
  token: z.string(),
  user: publicUserSchema,
});
export type AuthResponse = z.infer<typeof authResponseSchema>;

export const updatePlayerBodySchema = z
  .object({ username: usernameSchema.optional() })
  .refine((body) => Object.values(body).some((value) => value !== undefined), {
    message: 'Provide at least one field to update',
  });
export type UpdatePlayerBody = z.infer<typeof updatePlayerBodySchema>;

export const sessionStatusSchema = z.enum(['active', 'won', 'lost', 'abandoned']);
export type SessionStatus = z.infer<typeof sessionStatusSchema>;

export const createSessionBodySchema = z.object({
  mapId: z.enum(MAP_IDS).default(DEFAULT_MAP_ID),
});
export type CreateSessionBody = z.infer<typeof createSessionBodySchema>;

export const gameSessionSchema = z.object({
  id: z.uuid(),
  mapId: z.string(),
  status: sessionStatusSchema,
  currentWave: z.number().int(),
  score: z.number().int(),
  startedAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
});
export type GameSession = z.infer<typeof gameSessionSchema>;

export const completeSessionBodySchema = z.object({
  result: z.enum(['victory', 'defeat']),
  wavesCompleted: z.number().int().min(0).max(TOTAL_WAVES),
  enemiesKilled: z.number().int().min(0).max(TOTAL_ENEMIES),
  baseHealth: z.number().int().min(0).max(MAX_BASE_HEALTH),
});
export type CompleteSessionBody = z.infer<typeof completeSessionBodySchema>;

export const sessionIdParamsSchema = z.object({ id: z.uuid() });

export const leaderboardQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(10),
});
export type LeaderboardQuery = z.infer<typeof leaderboardQuerySchema>;

export const leaderboardEntrySchema = z.object({
  rank: z.number().int(),
  username: z.string(),
  score: z.number().int(),
  wavesCompleted: z.number().int(),
  achievedAt: z.iso.datetime(),
});
export type LeaderboardEntry = z.infer<typeof leaderboardEntrySchema>;

export const leaderboardResponseSchema = z.object({ entries: z.array(leaderboardEntrySchema) });
export type LeaderboardResponse = z.infer<typeof leaderboardResponseSchema>;

export const playerStatisticsSchema = z.object({
  gamesPlayed: z.number().int(),
  gamesWon: z.number().int(),
  gamesLost: z.number().int(),
  highestWave: z.number().int(),
  totalScore: z.number().int(),
});
export type PlayerStatistics = z.infer<typeof playerStatisticsSchema>;

export const apiErrorSchema = z.object({
  error: z.string(),
  message: z.string(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
