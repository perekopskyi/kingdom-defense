export type EnemyType = 'basic';

export interface EnemyConfig {
  readonly type: EnemyType;
  readonly name: string;
  readonly maxHealth: number;
  /** Cells per second. */
  readonly speed: number;
  readonly armor: number;
  /** Gold awarded on kill. */
  readonly reward: number;
  /** Base health removed when the enemy reaches the base. */
  readonly baseDamage: number;
  readonly flying: boolean;
}

export const ENEMIES: Readonly<Record<EnemyType, EnemyConfig>> = {
  basic: {
    type: 'basic',
    name: 'Basic',
    maxHealth: 60,
    speed: 1.5,
    armor: 0,
    reward: 5,
    baseDamage: 1,
    flying: false,
  },
};
