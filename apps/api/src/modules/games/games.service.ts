import { and, eq, sql } from 'drizzle-orm';
import {
  MIN_SECONDS_PER_WAVE,
  calculateScore,
  validateOutcome,
  type CompleteSessionBody,
  type CreateSessionBody,
  type GameSession,
} from '@kd/shared';
import type { Database } from '../../database/client';
import { gameProgress, gameSessions, playerStatistics } from '../../database/schema';
import { AppError, conflict, notFound } from '../../shared/errors';
import type { Clock } from '../../shared/types';

type SessionRow = typeof gameSessions.$inferSelect;

export function toGameSession(row: SessionRow): GameSession {
  return {
    id: row.id,
    mapId: row.mapId,
    status: row.status,
    currentWave: row.currentWave,
    score: row.score,
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt?.toISOString() ?? null,
  };
}

const unprocessable = (code: string, message: string) => new AppError(422, code, message);

/**
 * Game sessions and result validation. The client plays the game; the server only accepts
 * results that are consistent with the rules, owned by the caller, submitted once, and
 * not faster than the game allows. The score is computed here, never taken from the client.
 */
export class GamesService {
  constructor(
    private readonly db: Database,
    private readonly clock: Clock,
  ) {}

  /** Starts a session. Any session the player left running is marked abandoned. */
  async create(userId: string, body: CreateSessionBody): Promise<GameSession> {
    const now = this.clock();
    return this.db.transaction(async (tx) => {
      await tx
        .update(gameSessions)
        .set({ status: 'abandoned', completedAt: now })
        .where(and(eq(gameSessions.userId, userId), eq(gameSessions.status, 'active')));
      const [row] = await tx
        .insert(gameSessions)
        .values({ userId, mapId: body.mapId, startedAt: now })
        .returning();
      return toGameSession(row!);
    });
  }

  async get(userId: string, id: string): Promise<GameSession> {
    const [row] = await this.db
      .select()
      .from(gameSessions)
      .where(and(eq(gameSessions.id, id), eq(gameSessions.userId, userId)))
      .limit(1);
    // Other players' sessions are reported as missing, so ids cannot be probed.
    if (!row) throw notFound('Game session not found');
    return toGameSession(row);
  }

  async complete(userId: string, id: string, body: CompleteSessionBody): Promise<GameSession> {
    const outcomeError = validateOutcome(body);
    if (outcomeError) throw unprocessable('invalid_outcome', `Result rejected: ${outcomeError}`);

    return this.db.transaction(async (tx) => {
      // Lock the row so two concurrent completions cannot both succeed.
      const [session] = await tx
        .select()
        .from(gameSessions)
        .where(and(eq(gameSessions.id, id), eq(gameSessions.userId, userId)))
        .for('update')
        .limit(1);
      if (!session) throw notFound('Game session not found');
      if (session.status !== 'active') {
        throw conflict('session_not_active', `Session is already ${session.status}`);
      }

      const now = this.clock();
      const elapsedSeconds = (now.getTime() - session.startedAt.getTime()) / 1000;
      if (elapsedSeconds < body.wavesCompleted * MIN_SECONDS_PER_WAVE) {
        throw unprocessable('implausible_duration', 'Result submitted faster than possible');
      }

      const won = body.result === 'victory';
      const score = calculateScore(body);
      const [updated] = await tx
        .update(gameSessions)
        .set({
          status: won ? 'won' : 'lost',
          currentWave: body.wavesCompleted,
          enemiesKilled: body.enemiesKilled,
          baseHealth: body.baseHealth,
          score,
          completedAt: now,
        })
        .where(eq(gameSessions.id, id))
        .returning();

      await tx
        .insert(playerStatistics)
        .values({
          userId,
          gamesPlayed: 1,
          gamesWon: won ? 1 : 0,
          gamesLost: won ? 0 : 1,
          highestWave: body.wavesCompleted,
          totalScore: score,
        })
        .onConflictDoUpdate({
          target: playerStatistics.userId,
          set: {
            gamesPlayed: sql`${playerStatistics.gamesPlayed} + 1`,
            gamesWon: sql`${playerStatistics.gamesWon} + ${won ? 1 : 0}`,
            gamesLost: sql`${playerStatistics.gamesLost} + ${won ? 0 : 1}`,
            highestWave: sql`greatest(${playerStatistics.highestWave}, ${body.wavesCompleted})`,
            totalScore: sql`${playerStatistics.totalScore} + ${score}`,
          },
        });

      if (won) {
        await tx
          .insert(gameProgress)
          .values({ userId, mapId: session.mapId, unlockedLevel: 2, updatedAt: now })
          .onConflictDoUpdate({
            target: [gameProgress.userId, gameProgress.mapId],
            set: { unlockedLevel: sql`greatest(${gameProgress.unlockedLevel}, 2)`, updatedAt: now },
          });
      }

      return toGameSession(updated!);
    });
  }
}
