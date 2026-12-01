import { describe, expect, it, vi } from 'vitest';
import { GameState } from '@kd/shared';
import { GameEngine } from '../game/core/GameEngine';
import { ManualScheduler } from '../game/testing/ManualScheduler';
import { createTestGameplay } from '../game/testing/fixtures';
import { useGameStore } from '../stores/gameStore';
import { SessionReporter } from './SessionReporter';

const session = {
  id: '6f1c2c3e-1b1a-4c55-9a3f-5d7b6c1e2f30',
  mapId: 'meadow',
  status: 'active' as const,
  currentWave: 0,
  score: 0,
  startedAt: '2026-01-01T00:00:00.000Z',
  completedAt: null,
};

function setup(signedIn = true) {
  const scheduler = new ManualScheduler();
  const gameplay = createTestGameplay({ economy: { baseHealth: 1 } });
  const engine = new GameEngine({
    scheduler,
    renderer: { render: () => {}, destroy: () => {} },
    gameplay,
    waveCompletedPause: 0.1,
  });
  const api = {
    createSession: vi.fn(async () => session),
    completeSession: vi.fn(async () => ({ ...session, status: 'lost' as const, score: 123 })),
  };
  const reporter = new SessionReporter(engine, api, () => signedIn);
  engine.start();
  scheduler.tick(0);
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) scheduler.tick(50);
  };
  return { engine, gameplay, api, reporter, run };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('SessionReporter', () => {
  it('opens a session on a new game and submits the outcome when it ends', async () => {
    const { engine, gameplay, api, run } = setup();
    engine.startGame();
    expect(api.createSession).toHaveBeenCalledOnce();

    engine.startWave();
    run(1);
    for (const enemy of gameplay.world.enemies) enemy.health.current = 0;
    run(1); // wave 1 cleared → WAVE_COMPLETED → PREPARING
    engine.startWave();
    run(20); // undefended second wave breaks the 1-health base
    expect(engine.state).toBe(GameState.Defeat);
    await flush();

    expect(api.completeSession).toHaveBeenCalledWith(session.id, {
      result: 'defeat',
      wavesCompleted: 1,
      enemiesKilled: 2,
      baseHealth: 0,
    });
    expect(useGameStore.getState().scoreSave).toEqual({ state: 'saved', score: 123 });
  });

  it('does not contact the server for signed-out players', async () => {
    const { engine, api, run } = setup(false);
    engine.startGame();
    engine.startWave();
    run(20);
    await flush();
    expect(api.createSession).not.toHaveBeenCalled();
    expect(useGameStore.getState().scoreSave).toEqual({ state: 'signed-out' });
  });

  it('reports an error when the session could not be created', async () => {
    const { engine, api, run } = setup();
    api.createSession.mockRejectedValueOnce(new Error('offline'));
    engine.startGame();
    engine.startWave();
    run(20);
    await flush();
    expect(api.completeSession).not.toHaveBeenCalled();
    expect(useGameStore.getState().scoreSave.state).toBe('error');
  });
});
