import { describe, expect, it } from 'vitest';
import { GameState, type GridPoint } from '@kd/shared';
import type { TowerType } from '../config/towers';
import { GameEngine } from './GameEngine';
import { createGameplay } from './createGameplay';
import { ManualScheduler } from '../testing/ManualScheduler';

type Action = { build: TowerType; at: GridPoint } | { upgrade: number };

/**
 * A scripted player for the default map: builds and upgrades in a fixed order whenever
 * it can afford the next action. Used to check that the 10 waves are beatable but not trivial.
 */
const BUILD_ORDER: Action[] = [
  { build: 'archer', at: { col: 4, row: 3 } },
  { build: 'archer', at: { col: 6, row: 5 } },
  { build: 'cannon', at: { col: 6, row: 7 } },
  { build: 'mage', at: { col: 10, row: 5 } },
  { upgrade: 0 },
  { build: 'poison', at: { col: 4, row: 6 } },
  { upgrade: 1 },
  { build: 'archer', at: { col: 12, row: 4 } },
  { build: 'cannon', at: { col: 10, row: 7 } },
  { upgrade: 3 },
  { upgrade: 2 },
  { build: 'mage', at: { col: 15, row: 5 } },
  { build: 'archer', at: { col: 17, row: 7 } },
  { upgrade: 0 },
  { upgrade: 1 },
  { upgrade: 3 },
  { upgrade: 6 },
  { upgrade: 4 },
  { build: 'cannon', at: { col: 12, row: 7 } },
  { upgrade: 2 },
  { upgrade: 8 },
  { upgrade: 9 },
  { build: 'mage', at: { col: 6, row: 3 } },
  { upgrade: 5 },
  { upgrade: 6 },
  { upgrade: 7 },
  { upgrade: 10 },
];

function playFullGame(actions: readonly Action[]) {
  const scheduler = new ManualScheduler();
  const gameplay = createGameplay();
  const engine = new GameEngine({
    scheduler,
    renderer: { render: () => {}, destroy: () => {} },
    gameplay,
  });
  const towerIds: number[] = [];
  let next = 0;

  const spend = () => {
    while (next < actions.length) {
      const action = actions[next]!;
      if ('build' in action) {
        const result = engine.placeTower(action.build, action.at);
        if (!result.ok) {
          if (result.reason === 'insufficient-gold') return;
          throw new Error(`Build ${action.build} failed: ${result.reason}`);
        }
        towerIds.push(result.tower.id);
      } else {
        const id = towerIds[action.upgrade];
        if (id === undefined) throw new Error(`No tower #${action.upgrade}`);
        const result = engine.upgradeTower(id);
        if (!result.ok) {
          if (result.reason === 'insufficient-gold') return;
          throw new Error(`Upgrade #${action.upgrade} failed: ${result.reason}`);
        }
      }
      next += 1;
    }
  };

  engine.start();
  scheduler.tick(0);
  engine.startGame();
  for (let frame = 0; frame < 200_000; frame++) {
    if (engine.state === GameState.Victory || engine.state === GameState.Defeat) break;
    if (engine.state === GameState.Preparing) {
      spend();
      engine.startWave();
    }
    if (engine.state === GameState.Playing && frame % 30 === 0) spend();
    scheduler.tick(50);
  }
  return { engine, gameplay };
}

describe('full game', () => {
  it('a reasonable defense survives all 10 waves', () => {
    const { engine, gameplay } = playFullGame(BUILD_ORDER);
    expect(engine.state).toBe(GameState.Victory);
    expect(gameplay.waves.currentWave).toBe(10);
    expect(gameplay.world.baseHealth).toBeGreaterThan(0);
  });

  it('an undefended kingdom falls', () => {
    const { engine, gameplay } = playFullGame([]);
    expect(engine.state).toBe(GameState.Defeat);
    expect(gameplay.waves.currentWave).toBeLessThan(10);
  });
});
