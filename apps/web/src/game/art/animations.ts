import type { EnemyType } from '../config/enemies';
import { PALETTE } from './palette';
import { decodeAnimation, type FrameRows, type PixelAnimation } from './pixelArt';
import { BAT_DEATH_BODY, BAT_FLAP } from './sprites/bat';
import { GOBLIN_DEATH_BODY, GOBLIN_WALK } from './sprites/goblin';
import { OGRE_DEATH, OGRE_STOMP, OGRE_WALK } from './sprites/ogre';
import { ORC_DEATH_BODY, ORC_WALK } from './sprites/orc';
import { POOF } from './sprites/poof';
import { SHADOW } from './sprites/shadow';
import { WOLF_DEATH_BODY, WOLF_RUN } from './sprites/wolf';

const decode = (label: string, frames: readonly FrameRows[]) =>
  decodeAnimation(frames, PALETTE, label);

/** Every pixel-art animation in the game, decoded once at start-up. */
export const ANIMATIONS = {
  shadow: decode('shadow', [SHADOW]),
  'goblin:walk': decode('goblin:walk', GOBLIN_WALK),
  'goblin:death': decode('goblin:death', [...GOBLIN_DEATH_BODY, ...POOF]),
  'wolf:run': decode('wolf:run', WOLF_RUN),
  'wolf:death': decode('wolf:death', [...WOLF_DEATH_BODY, ...POOF]),
  'orc:walk': decode('orc:walk', ORC_WALK),
  'orc:death': decode('orc:death', [...ORC_DEATH_BODY, ...POOF]),
  'bat:flap': decode('bat:flap', BAT_FLAP),
  'bat:death': decode('bat:death', [...BAT_DEATH_BODY, ...POOF]),
  'ogre:walk': decode('ogre:walk', OGRE_WALK),
  'ogre:stomp': decode('ogre:stomp', OGRE_STOMP),
  'ogre:death': decode('ogre:death', OGRE_DEATH),
} satisfies Record<string, PixelAnimation>;

export type AnimationKey = keyof typeof ANIMATIONS;

export interface EnemyArt {
  readonly walk: AnimationKey;
  readonly death: AnimationKey;
  /** World pixels travelled per walk frame, so feet do not slide. */
  readonly stride: number;
  /** Seconds each death frame stays on screen. */
  readonly deathFrameSeconds: number;
  /** World pixels the body floats above its shadow; flyers only. */
  readonly hover?: number;
  /** Played where the enemy reaches the castle. */
  readonly strike?: AnimationKey;
  /** Shadow width relative to a 16-pixel-wide sprite. */
  readonly shadowScale?: number;
}

/** Enemies drawn as pixel art; any type missing here falls back to placeholder art. */
export const ENEMY_ART: Partial<Record<EnemyType, EnemyArt>> = {
  basic: { walk: 'goblin:walk', death: 'goblin:death', stride: 8, deathFrameSeconds: 0.09 },
  fast: { walk: 'wolf:run', death: 'wolf:death', stride: 10, deathFrameSeconds: 0.08 },
  tank: { walk: 'orc:walk', death: 'orc:death', stride: 7, deathFrameSeconds: 0.1 },
  flying: {
    walk: 'bat:flap',
    death: 'bat:death',
    // Wings beat on their own; the stride only sets the flap rate.
    stride: 6,
    deathFrameSeconds: 0.08,
    hover: 14,
    shadowScale: 0.8,
  },
  boss: {
    walk: 'ogre:walk',
    death: 'ogre:death',
    stride: 9,
    deathFrameSeconds: 0.14,
    strike: 'ogre:stomp',
    shadowScale: 2,
  },
};
