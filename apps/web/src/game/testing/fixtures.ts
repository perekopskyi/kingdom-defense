import type { MapConfig } from '../config/map';
import { createGameplay, type Gameplay } from '../core/createGameplay';
import type { EnemyEntity, TowerEntity } from '../entities/Entity';

/** 10 × 3 map with a straight path along row 1, 10 px cells (path length 90 px). */
export const STRAIGHT_MAP: MapConfig = {
  id: 'straight',
  cols: 10,
  rows: 3,
  cellSize: 10,
  waypoints: [
    { col: 0, row: 1 },
    { col: 9, row: 1 },
  ],
};

export function createTestGameplay(): Gameplay {
  return createGameplay({ map: STRAIGHT_MAP, spawnInterval: null });
}

/** Runs `seconds` of simulation at a 60 Hz fixed step. */
export function simulate(gameplay: Gameplay, seconds: number, dt = 1 / 60): void {
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    for (const system of gameplay.systems) system.update(dt);
  }
}

let nextId = 1000;

export function makeEnemy(overrides: Partial<EnemyEntity> = {}): EnemyEntity {
  return {
    id: nextId++,
    kind: 'enemy',
    type: 'basic',
    position: { x: 0, y: 0 },
    health: { current: 100, max: 100, armor: 0 },
    movement: { speed: 10, distance: 0, pathIndex: 0 },
    reward: 5,
    baseDamage: 1,
    flying: false,
    ...overrides,
  };
}

export function makeTower(overrides: Partial<TowerEntity> = {}): TowerEntity {
  return {
    id: nextId++,
    kind: 'tower',
    type: 'archer',
    cell: { col: 0, row: 0 },
    position: { x: 0, y: 0 },
    level: 1,
    attack: {
      damage: 10,
      range: 50,
      attacksPerSecond: 1,
      cooldown: 0,
      projectileSpeed: 100,
      canTargetFlying: false,
    },
    targetId: null,
    ...overrides,
  };
}
