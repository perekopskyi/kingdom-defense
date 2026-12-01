import { asc, desc, eq, inArray } from 'drizzle-orm';
import type { LeaderboardEntry } from '@kd/shared';
import type { Database } from '../../database/client';
import { gameSessions, users } from '../../database/schema';

/** Each player's best finished game, highest score first; earlier achievement wins ties. */
export class LeaderboardService {
  constructor(private readonly db: Database) {}

  async top(limit: number): Promise<LeaderboardEntry[]> {
    const best = this.db
      .selectDistinctOn([gameSessions.userId], {
        userId: gameSessions.userId,
        score: gameSessions.score,
        wavesCompleted: gameSessions.currentWave,
        completedAt: gameSessions.completedAt,
      })
      .from(gameSessions)
      .where(inArray(gameSessions.status, ['won', 'lost']))
      .orderBy(gameSessions.userId, desc(gameSessions.score), asc(gameSessions.completedAt))
      .as('best');

    const rows = await this.db
      .select({
        username: users.username,
        score: best.score,
        wavesCompleted: best.wavesCompleted,
        completedAt: best.completedAt,
      })
      .from(best)
      .innerJoin(users, eq(users.id, best.userId))
      .orderBy(desc(best.score), asc(best.completedAt))
      .limit(limit);

    return rows.map((row, index) => ({
      rank: index + 1,
      username: row.username,
      score: row.score,
      wavesCompleted: row.wavesCompleted,
      achievedAt: (row.completedAt ?? new Date(0)).toISOString(),
    }));
  }
}
