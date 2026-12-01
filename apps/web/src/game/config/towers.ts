export type TowerType = 'archer';

export interface TowerLevelStats {
  readonly damage: number;
  /** Cells. */
  readonly range: number;
  readonly attacksPerSecond: number;
  /** Cells per second. */
  readonly projectileSpeed: number;
  /** Gold to reach this level; the first level's cost is the build cost. */
  readonly cost: number;
}

export interface TowerConfig {
  readonly type: TowerType;
  readonly name: string;
  readonly canTargetFlying: boolean;
  /** Index 0 is level 1. */
  readonly levels: readonly [TowerLevelStats, ...TowerLevelStats[]];
}

export const TOWERS: Readonly<Record<TowerType, TowerConfig>> = {
  archer: {
    type: 'archer',
    name: 'Archer Tower',
    canTargetFlying: true,
    levels: [
      { damage: 12, range: 3, attacksPerSecond: 1.5, projectileSpeed: 10, cost: 50 },
      { damage: 18, range: 3.25, attacksPerSecond: 1.8, projectileSpeed: 11, cost: 40 },
      { damage: 26, range: 3.5, attacksPerSecond: 2.1, projectileSpeed: 12, cost: 60 },
    ],
  },
};
