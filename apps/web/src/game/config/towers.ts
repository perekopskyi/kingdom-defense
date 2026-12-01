export type TowerType = 'archer' | 'cannon' | 'mage' | 'poison';

/** Physical damage is reduced by armor; magic and poison ignore it. */
export type DamageType = 'physical' | 'magic';

export type ProjectileVisual = 'arrow' | 'cannonball' | 'bolt' | 'venom';

export interface PoisonStats {
  readonly damagePerSecond: number;
  /** Seconds. */
  readonly duration: number;
}

export interface TowerLevelStats {
  readonly damage: number;
  /** Cells. */
  readonly range: number;
  readonly attacksPerSecond: number;
  /** Cells per second. */
  readonly projectileSpeed: number;
  /** Gold to reach this level; the first level's cost is the build cost. */
  readonly cost: number;
  /** Cells; 0 means single target. */
  readonly splashRadius?: number;
  /** Enemies hit per attack; defaults to 1. */
  readonly targets?: number;
  readonly poison?: PoisonStats;
}

export interface TowerConfig {
  readonly type: TowerType;
  readonly name: string;
  readonly description: string;
  readonly damageType: DamageType;
  readonly canTargetFlying: boolean;
  readonly projectile: ProjectileVisual;
  /** Index 0 is level 1. */
  readonly levels: readonly [TowerLevelStats, ...TowerLevelStats[]];
}

export const TOWERS: Readonly<Record<TowerType, TowerConfig>> = {
  archer: {
    type: 'archer',
    name: 'Archer Tower',
    description: 'Fast single-target shots. Hits flying enemies.',
    damageType: 'physical',
    canTargetFlying: true,
    projectile: 'arrow',
    levels: [
      { damage: 12, range: 3, attacksPerSecond: 1.6, projectileSpeed: 10, cost: 50 },
      { damage: 18, range: 3.25, attacksPerSecond: 1.9, projectileSpeed: 11, cost: 45 },
      { damage: 27, range: 3.5, attacksPerSecond: 2.2, projectileSpeed: 12, cost: 70 },
    ],
  },
  cannon: {
    type: 'cannon',
    name: 'Cannon Tower',
    description: 'Slow, heavy shells that damage everything nearby. Ground only.',
    damageType: 'physical',
    canTargetFlying: false,
    projectile: 'cannonball',
    levels: [
      {
        damage: 40,
        range: 2.75,
        attacksPerSecond: 0.5,
        projectileSpeed: 5,
        cost: 90,
        splashRadius: 1,
      },
      {
        damage: 65,
        range: 3,
        attacksPerSecond: 0.55,
        projectileSpeed: 5.5,
        cost: 80,
        splashRadius: 1.15,
      },
      {
        damage: 100,
        range: 3.25,
        attacksPerSecond: 0.6,
        projectileSpeed: 6,
        cost: 120,
        splashRadius: 1.3,
      },
    ],
  },
  mage: {
    type: 'mage',
    name: 'Mage Tower',
    description: 'Long-range magic that ignores armor and strikes several enemies.',
    damageType: 'magic',
    canTargetFlying: true,
    projectile: 'bolt',
    levels: [
      { damage: 18, range: 4, attacksPerSecond: 0.8, projectileSpeed: 9, cost: 110, targets: 2 },
      { damage: 26, range: 4.25, attacksPerSecond: 0.9, projectileSpeed: 10, cost: 90, targets: 3 },
      { damage: 38, range: 4.5, attacksPerSecond: 1, projectileSpeed: 11, cost: 140, targets: 4 },
    ],
  },
  poison: {
    type: 'poison',
    name: 'Poison Tower',
    description: 'Weak hit that poisons the target for a long time. Ground only.',
    damageType: 'magic',
    canTargetFlying: false,
    projectile: 'venom',
    levels: [
      {
        damage: 4,
        range: 3,
        attacksPerSecond: 1,
        projectileSpeed: 7,
        cost: 70,
        poison: { damagePerSecond: 10, duration: 4 },
      },
      {
        damage: 6,
        range: 3.25,
        attacksPerSecond: 1.1,
        projectileSpeed: 7.5,
        cost: 60,
        poison: { damagePerSecond: 17, duration: 4.5 },
      },
      {
        damage: 8,
        range: 3.5,
        attacksPerSecond: 1.2,
        projectileSpeed: 8,
        cost: 90,
        poison: { damagePerSecond: 28, duration: 5 },
      },
    ],
  },
};

export const TOWER_TYPES = Object.keys(TOWERS) as TowerType[];
