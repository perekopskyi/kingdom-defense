export type EnemyType = 'basic' | 'fast' | 'tank' | 'flying' | 'boss';

export interface EnemyConfig {
  readonly type: EnemyType;
  readonly name: string;
  readonly maxHealth: number;
  /** Cells per second. */
  readonly speed: number;
  /** Reduces physical damage; see `calculateDamage`. */
  readonly armor: number;
  /** Gold awarded on kill. */
  readonly reward: number;
  /** Base health removed when the enemy reaches the base. */
  readonly baseDamage: number;
  /** Flying enemies can only be hit by towers with `canTargetFlying`, and ignore splash. */
  readonly flying: boolean;
  readonly boss: boolean;
}

export const ENEMIES: Readonly<Record<EnemyType, EnemyConfig>> = {
  basic: {
    type: 'basic',
    name: 'Footman',
    maxHealth: 60,
    speed: 1.5,
    armor: 0,
    reward: 5,
    baseDamage: 1,
    flying: false,
    boss: false,
  },
  fast: {
    type: 'fast',
    name: 'Runner',
    maxHealth: 35,
    speed: 2.6,
    armor: 0,
    reward: 5,
    baseDamage: 1,
    flying: false,
    boss: false,
  },
  tank: {
    type: 'tank',
    name: 'Brute',
    maxHealth: 260,
    speed: 0.8,
    armor: 40,
    reward: 14,
    baseDamage: 2,
    flying: false,
    boss: false,
  },
  flying: {
    type: 'flying',
    name: 'Wyvern',
    maxHealth: 80,
    speed: 1.8,
    armor: 0,
    reward: 9,
    baseDamage: 1,
    flying: true,
    boss: false,
  },
  boss: {
    type: 'boss',
    name: 'Warlord',
    maxHealth: 2200,
    speed: 0.55,
    armor: 50,
    reward: 150,
    baseDamage: 10,
    flying: false,
    boss: true,
  },
};
