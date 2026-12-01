import { GameState, type CompleteSessionBody } from '@kd/shared';
import type { GameEngine } from '../game/core/GameEngine';
import type { ApiClient } from '../api/client';
import { ApiError } from '../api/client';
import { useGameStore } from '../stores/gameStore';
import { useAuthStore } from '../stores/authStore';

/**
 * Reports games to the server for signed-in players: opens a session when a game starts and
 * submits the outcome when it ends. Gameplay never waits on the network; if the server is
 * unreachable the game simply is not recorded.
 */
export class SessionReporter {
  private session: Promise<string | null> = Promise.resolve(null);
  private kills = 0;
  private wavesCompleted = 0;
  private readonly cleanups: (() => void)[] = [];

  constructor(
    private readonly engine: GameEngine,
    private readonly api: Pick<ApiClient, 'createSession' | 'completeSession'>,
    private readonly isSignedIn: () => boolean = () =>
      useAuthStore.getState().status === 'signed-in',
  ) {
    const { events } = engine.gameplay.world;
    this.cleanups.push(
      events.on('reset', () => this.onNewGame()),
      events.on('enemyKilled', () => (this.kills += 1)),
      events.on('waveCompleted', ({ wave }) => (this.wavesCompleted = wave)),
      engine.onStateChange((next) => {
        if (next === GameState.Victory || next === GameState.Defeat) {
          void this.onGameOver(next === GameState.Victory ? 'victory' : 'defeat');
        }
      }),
    );
  }

  destroy(): void {
    for (const cleanup of this.cleanups) cleanup();
  }

  private onNewGame(): void {
    this.kills = 0;
    this.wavesCompleted = 0;
    useGameStore.setState({ scoreSave: { state: 'idle' } });
    this.session = this.isSignedIn()
      ? this.api.createSession().then(
          (session) => session.id,
          () => null,
        )
      : Promise.resolve(null);
  }

  private async onGameOver(result: CompleteSessionBody['result']): Promise<void> {
    const outcome: CompleteSessionBody = {
      result,
      wavesCompleted: this.wavesCompleted,
      enemiesKilled: this.kills,
      baseHealth: this.engine.gameplay.world.baseHealth,
    };
    if (!this.isSignedIn()) {
      useGameStore.setState({ scoreSave: { state: 'signed-out' } });
      return;
    }
    useGameStore.setState({ scoreSave: { state: 'saving' } });
    const sessionId = await this.session;
    if (!sessionId) {
      useGameStore.setState({
        scoreSave: { state: 'error', message: 'The server was unreachable when the game started' },
      });
      return;
    }
    try {
      const saved = await this.api.completeSession(sessionId, outcome);
      useGameStore.setState({ scoreSave: { state: 'saved', score: saved.score } });
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'Could not save the result';
      useGameStore.setState({ scoreSave: { state: 'error', message } });
    }
  }
}
