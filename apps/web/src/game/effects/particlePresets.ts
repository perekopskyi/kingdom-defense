import type { EnemyType } from '../config/enemies';
import type { ProjectileVisual } from '../config/towers';
import type { BurstConfig } from './ParticleSystem';

export const IMPACT: Readonly<Record<ProjectileVisual, BurstConfig>> = {
  arrow: {
    count: 4,
    speed: [40, 110],
    life: [0.15, 0.3],
    tint: [0xf5e6c8, 0xd0b080],
    scale: [0.5, 0.1],
  },
  cannonball: { count: 0, speed: [0, 0], life: [0, 0], tint: 0, scale: [0, 0] },
  bolt: {
    count: 7,
    speed: [60, 160],
    life: [0.2, 0.4],
    tint: [0x9fc2ff, 0xffffff, 0xc7b6ff],
    scale: [0.7, 0.1],
    drag: 0.05,
  },
  venom: {
    count: 6,
    speed: [20, 70],
    life: [0.3, 0.6],
    tint: [0x9dff5a, 0x5fd13a],
    scale: [0.6, 0.2],
    gravity: -40,
  },
};

export const EXPLOSION: BurstConfig = {
  count: 22,
  speed: [60, 220],
  life: [0.25, 0.6],
  tint: [0xffd76a, 0xff9a3c, 0xff5b3a, 0x777777],
  scale: [1.1, 0.2],
  drag: 0.02,
};

export const SMOKE: BurstConfig = {
  count: 8,
  speed: [10, 40],
  life: [0.5, 0.9],
  tint: [0x5a5a5a, 0x777777],
  scale: [0.8, 1.6],
  gravity: -30,
  jitter: 10,
};

const DEATH_TINTS: Readonly<Record<EnemyType, readonly number[]>> = {
  basic: [0xb03a3a, 0x6a1f1f],
  fast: [0xf0a050, 0xb06020],
  tank: [0x8a8f96, 0x4a4d52],
  flying: [0x9a75e0, 0x5a3d8a],
  boss: [0xffd76a, 0xb03a3a, 0x4a1010],
};

export function deathBurst(type: EnemyType): BurstConfig {
  const boss = type === 'boss';
  return {
    count: boss ? 60 : 12,
    speed: boss ? [80, 320] : [40, 140],
    life: boss ? [0.6, 1.2] : [0.3, 0.6],
    tint: DEATH_TINTS[type],
    scale: boss ? [1.4, 0.2] : [0.8, 0.1],
    gravity: type === 'flying' ? 0 : 220,
    drag: 0.1,
  };
}

export const BUILD_DUST: BurstConfig = {
  count: 14,
  speed: [30, 90],
  life: [0.4, 0.7],
  tint: [0xc8a96a, 0xa08850],
  scale: [0.9, 0.3],
  angle: -Math.PI / 2,
  spread: Math.PI * 1.4,
  gravity: 120,
  jitter: 16,
};

export const UPGRADE_SPARKLE: BurstConfig = {
  count: 18,
  speed: [30, 120],
  life: [0.5, 0.9],
  tint: [0xffd76a, 0xfff2b0, 0xffffff],
  scale: [0.7, 0.1],
  angle: -Math.PI / 2,
  spread: Math.PI,
  gravity: -20,
  jitter: 14,
};

export const COINS: BurstConfig = {
  count: 10,
  speed: [60, 140],
  life: [0.5, 0.8],
  tint: [0xffd76a, 0xe0b44c],
  scale: [0.7, 0.4],
  angle: -Math.PI / 2,
  spread: Math.PI * 0.8,
  gravity: 320,
};

export const BASE_HIT: BurstConfig = {
  count: 16,
  speed: [50, 160],
  life: [0.3, 0.6],
  tint: [0xff5b5b, 0xffb0b0],
  scale: [0.9, 0.1],
};

/** Rises from a poisoned enemy every few frames; readable on any sprite colour. */
export const POISON_BUBBLES: BurstConfig = {
  count: 2,
  speed: [5, 20],
  life: [0.4, 0.7],
  tint: [0x9dff5a, 0xd4ff9a, 0x5fd13a],
  scale: [0.85, 0.3],
  gravity: -60,
  jitter: 10,
};

/** One speck left behind a projectile every few frames. */
export const TRAIL: Readonly<Record<ProjectileVisual, BurstConfig>> = {
  arrow: { count: 1, speed: [0, 6], life: [0.12, 0.2], tint: 0xf5e6c8, scale: [0.35, 0.1] },
  cannonball: {
    count: 1,
    speed: [0, 8],
    life: [0.25, 0.4],
    tint: [0x777777, 0x5a5a5a],
    scale: [0.6, 0.9],
    gravity: -20,
  },
  bolt: {
    count: 1,
    speed: [0, 12],
    life: [0.2, 0.35],
    tint: [0x9fc2ff, 0xc7b6ff, 0xffffff],
    scale: [0.55, 0.1],
  },
  venom: { count: 1, speed: [0, 8], life: [0.2, 0.35], tint: 0x9dff5a, scale: [0.45, 0.1] },
};
