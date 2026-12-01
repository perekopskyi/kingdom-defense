import type { EnemyType } from './enemies';

export interface SpawnGroup {
  readonly enemy: EnemyType;
  readonly count: number;
  /** Seconds between spawns within the group. */
  readonly interval: number;
  /** Seconds after the wave starts before the first spawn of this group. */
  readonly delay?: number;
}

export interface WaveConfig {
  readonly groups: readonly SpawnGroup[];
  /** Multiplies enemy max health; drives difficulty growth across waves. */
  readonly healthMultiplier: number;
  /** Gold granted when the wave is cleared. */
  readonly bonusGold: number;
}

export const WAVES: readonly WaveConfig[] = [
  {
    healthMultiplier: 1,
    bonusGold: 25,
    groups: [{ enemy: 'basic', count: 8, interval: 1.1 }],
  },
  {
    healthMultiplier: 1.05,
    bonusGold: 30,
    groups: [
      { enemy: 'basic', count: 10, interval: 0.9 },
      { enemy: 'fast', count: 5, interval: 0.7, delay: 6 },
    ],
  },
  {
    healthMultiplier: 1.1,
    bonusGold: 35,
    groups: [
      { enemy: 'fast', count: 10, interval: 0.55 },
      { enemy: 'basic', count: 10, interval: 0.9, delay: 3 },
    ],
  },
  {
    healthMultiplier: 1.2,
    bonusGold: 40,
    groups: [
      { enemy: 'tank', count: 3, interval: 3 },
      { enemy: 'basic', count: 12, interval: 0.8, delay: 2 },
    ],
  },
  {
    healthMultiplier: 1.3,
    bonusGold: 45,
    groups: [
      { enemy: 'flying', count: 6, interval: 1.3 },
      { enemy: 'basic', count: 12, interval: 0.75, delay: 4 },
    ],
  },
  {
    healthMultiplier: 1.45,
    bonusGold: 50,
    groups: [
      { enemy: 'fast', count: 16, interval: 0.45 },
      { enemy: 'tank', count: 4, interval: 2.5, delay: 5 },
    ],
  },
  {
    healthMultiplier: 1.6,
    bonusGold: 55,
    groups: [
      { enemy: 'tank', count: 6, interval: 2.2 },
      { enemy: 'flying', count: 8, interval: 1.1, delay: 3 },
    ],
  },
  {
    healthMultiplier: 1.75,
    bonusGold: 60,
    groups: [
      { enemy: 'basic', count: 16, interval: 0.6 },
      { enemy: 'fast', count: 10, interval: 0.5, delay: 6 },
      { enemy: 'flying', count: 6, interval: 1, delay: 10 },
    ],
  },
  {
    healthMultiplier: 1.9,
    bonusGold: 70,
    groups: [
      { enemy: 'tank', count: 8, interval: 1.8 },
      { enemy: 'flying', count: 10, interval: 0.9, delay: 4 },
      { enemy: 'fast', count: 12, interval: 0.45, delay: 9 },
    ],
  },
  {
    healthMultiplier: 1.9,
    bonusGold: 0,
    groups: [
      { enemy: 'fast', count: 10, interval: 0.5 },
      { enemy: 'tank', count: 4, interval: 2, delay: 3 },
      { enemy: 'flying', count: 8, interval: 1, delay: 6 },
      { enemy: 'boss', count: 1, interval: 1, delay: 12 },
    ],
  },
];
