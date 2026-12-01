import type { MapConfig } from '../config/map';
import type { WaveConfig } from '../config/waves';
import { createGameplay, type Gameplay, type GameplayOptions } from '../core/createGameplay';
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

export const TWO_SMALL_WAVES: readonly WaveConfig[] = [
  { healthMultiplier: 1, bonusGold: 10, groups: [{ enemy: 'basic', count: 2, interval: 0.5 }] },
  { healthMultiplier: 1, bonusGold: 20, groups: [{ enemy: 'fast', count: 2, interval: 0.5 }] },
];

/** Small deterministic gameplay: straight map, two short waves, plenty of gold. */
export function createTestGameplay(options: GameplayOptions = {}): Gameplay {
  return createGameplay({
    map: STRAIGHT_MAP,
    waves: TWO_SMALL_WAVES,
    ...options,
    economy: { startingGold: 1000, ...options.economy },
  });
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
    boss: false,
    poison: { damagePerSecond: 0, remaining: 0 },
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
      damageType: 'physical',
      range: 50,
      attacksPerSecond: 1,
      cooldown: 0,
      projectileSpeed: 100,
      projectile: 'arrow',
      canTargetFlying: false,
      splashRadius: 0,
      targets: 1,
      poison: null,
    },
    targetId: null,
    totalSpent: 50,
    ...overrides,
  };
}
