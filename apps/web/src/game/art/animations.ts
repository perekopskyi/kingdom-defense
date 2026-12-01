import type { EnemyType } from '../config/enemies';
import { PALETTE } from './palette';
import { decodeAnimation, type PixelAnimation } from './pixelArt';
import { GOBLIN_DEATH_BODY, GOBLIN_WALK } from './sprites/goblin';
import { POOF } from './sprites/poof';

/** Every pixel-art animation in the game, decoded once at start-up. */
export const ANIMATIONS = {
  'goblin:walk': decodeAnimation(GOBLIN_WALK, PALETTE, 'goblin:walk'),
  'goblin:death': decodeAnimation([...GOBLIN_DEATH_BODY, ...POOF], PALETTE, 'goblin:death'),
} satisfies Record<string, PixelAnimation>;

export type AnimationKey = keyof typeof ANIMATIONS;

export interface EnemyArt {
  readonly walk: AnimationKey;
  readonly death: AnimationKey;
  /** World pixels travelled per walk frame, so feet do not slide. */
  readonly stride: number;
}

/** Enemies drawn as pixel art; the rest still use the placeholder vector art. */
export const ENEMY_ART: Partial<Record<EnemyType, EnemyArt>> = {
  basic: { walk: 'goblin:walk', death: 'goblin:death', stride: 8 },
};
