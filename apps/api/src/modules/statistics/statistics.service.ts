import { eq } from 'drizzle-orm';
import type { PlayerStatistics } from '@kd/shared';
import type { Database } from '../../database/client';
import { playerStatistics } from '../../database/schema';

const EMPTY: PlayerStatistics = {
  gamesPlayed: 0,
  gamesWon: 0,
  gamesLost: 0,
  highestWave: 0,
  totalScore: 0,
};

export class StatisticsService {
  constructor(private readonly db: Database) {}

  async forUser(userId: string): Promise<PlayerStatistics> {
    const [row] = await this.db
      .select({
        gamesPlayed: playerStatistics.gamesPlayed,
        gamesWon: playerStatistics.gamesWon,
        gamesLost: playerStatistics.gamesLost,
        highestWave: playerStatistics.highestWave,
        totalScore: playerStatistics.totalScore,
      })
      .from(playerStatistics)
      .where(eq(playerStatistics.userId, userId))
      .limit(1);
    return row ?? EMPTY;
  }
}
