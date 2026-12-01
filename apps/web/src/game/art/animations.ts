import type { EnemyType } from '../config/enemies';
import type { ProjectileVisual, TowerType } from '../config/towers';
import { PALETTE } from './palette';
import { decodeAnimation, type FrameRows, type PixelAnimation } from './pixelArt';
import { BAT_DEATH_BODY, BAT_FLAP } from './sprites/bat';
import { GOBLIN_DEATH_BODY, GOBLIN_WALK } from './sprites/goblin';
import { OGRE_DEATH, OGRE_STOMP, OGRE_STOMP_LIFT, OGRE_WALK } from './sprites/ogre';
import { silhouette } from './compose';
import { ORC_DEATH_BODY, ORC_WALK } from './sprites/orc';
import { CASTLE_FRAMES, CAVE_FRAMES, DECOR, TREE } from './sprites/map';
import { EXPLOSION_FRAMES } from './sprites/explosion';
import { POOF } from './sprites/poof';
import { ARROW, BOLT, CANNONBALL, VENOM } from './sprites/projectiles';
import { SHADOW } from './sprites/shadow';
import { TOWER_LEVELS, towerBuild, towerIdle, towerShot, type TowerLevel } from './sprites/towers';
import { TOWERS } from '../config/towers';
import { WOLF_DEATH_BODY, WOLF_RUN } from './sprites/wolf';

const decode = (label: string, frames: readonly FrameRows[]) =>
  decodeAnimation(frames, PALETTE, label);

/** The walk cycle as white silhouettes, shown for a moment when the enemy is hit. */
const decodeFlash = (label: string, walk: readonly FrameRows[]) =>
  decode(
    label,
    walk.map((frame) => silhouette(frame)),
  );

/** From the tower config, so a new tower type cannot be missed here. */
const TOWER_TYPES = Object.keys(TOWERS) as TowerType[];

export type TowerAnimationKind = 'idle' | 'shot' | 'build';

const TOWER_FRAMES: Readonly<
  Record<TowerAnimationKind, (type: TowerType, level: TowerLevel) => FrameRows[]>
> = { idle: towerIdle, shot: towerShot, build: towerBuild };

type TowerAnimationKey = `tower:${TowerType}:${TowerLevel}:${TowerAnimationKind}`;

const TOWER_ANIMATIONS = Object.fromEntries(
  TOWER_TYPES.flatMap((type) =>
    TOWER_LEVELS.flatMap((level) =>
      (Object.keys(TOWER_FRAMES) as TowerAnimationKind[]).map((kind) => {
        const key = `tower:${type}:${level}:${kind}`;
        return [key, decode(key, TOWER_FRAMES[kind](type, level))];
      }),
    ),
  ),
) as Record<TowerAnimationKey, PixelAnimation>;

export type DecorKind = keyof typeof DECOR;
const DECOR_TILES = Object.fromEntries(
  (Object.keys(DECOR) as DecorKind[]).map((kind) => [
    `decor:${kind}`,
    decode(`decor ${kind}`, [DECOR[kind]]),
  ]),
) as Record<`decor:${DecorKind}`, PixelAnimation>;

/** Every pixel-art animation in the game, decoded once at start-up. */
export const ANIMATIONS = {
  ...TOWER_ANIMATIONS,
  ...DECOR_TILES,
  tree: decode('tree', [TREE]),
  cave: decode('cave', CAVE_FRAMES),
  castle: decode('castle', CASTLE_FRAMES),
  'castle:flash': decode(
    'castle:flash',
    CASTLE_FRAMES.map((frame) => silhouette(frame)),
  ),
  'projectile:arrow': decode('projectile:arrow', ARROW),
  'projectile:cannonball': decode('projectile:cannonball', CANNONBALL),
  'projectile:bolt': decode('projectile:bolt', BOLT),
  'projectile:venom': decode('projectile:venom', VENOM),
  shadow: decode('shadow', [SHADOW]),
  explosion: decode('explosion', EXPLOSION_FRAMES),
  'goblin:walk': decode('goblin:walk', GOBLIN_WALK),
  'goblin:flash': decodeFlash('goblin:flash', GOBLIN_WALK),
  'goblin:death': decode('goblin:death', [...GOBLIN_DEATH_BODY, ...POOF]),
  'wolf:run': decode('wolf:run', WOLF_RUN),
  'wolf:flash': decodeFlash('wolf:flash', WOLF_RUN),
  'wolf:death': decode('wolf:death', [...WOLF_DEATH_BODY, ...POOF]),
  'orc:walk': decode('orc:walk', ORC_WALK),
  'orc:flash': decodeFlash('orc:flash', ORC_WALK),
  'orc:death': decode('orc:death', [...ORC_DEATH_BODY, ...POOF]),
  'bat:flap': decode('bat:flap', BAT_FLAP),
  'bat:flash': decodeFlash('bat:flash', BAT_FLAP),
  'bat:death': decode('bat:death', [...BAT_DEATH_BODY, ...POOF]),
  'ogre:walk': decode('ogre:walk', OGRE_WALK),
  'ogre:stomp': decode('ogre:stomp', OGRE_STOMP),
  'ogre:flash': decodeFlash('ogre:flash', OGRE_WALK),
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
  /** White silhouettes of the walk cycle, frame for frame. */
  readonly flash: AnimationKey;
  /** Played where the enemy reaches the castle. */
  readonly strike?: AnimationKey;
  /** World pixels the body rises during each strike frame. */
  readonly strikeLift?: readonly number[];
  /** Shadow width relative to a 16-pixel-wide sprite. */
  readonly shadowScale?: number;
}

/** Enemies drawn as pixel art; any type missing here falls back to placeholder art. */
export const ENEMY_ART: Partial<Record<EnemyType, EnemyArt>> = {
  basic: {
    walk: 'goblin:walk',
    flash: 'goblin:flash',
    death: 'goblin:death',
    stride: 8,
    deathFrameSeconds: 0.09,
  },
  fast: {
    walk: 'wolf:run',
    flash: 'wolf:flash',
    death: 'wolf:death',
    stride: 10,
    deathFrameSeconds: 0.08,
  },
  tank: {
    walk: 'orc:walk',
    flash: 'orc:flash',
    death: 'orc:death',
    stride: 7,
    deathFrameSeconds: 0.1,
  },
  flying: {
    walk: 'bat:flap',
    flash: 'bat:flash',
    death: 'bat:death',
    // Wings beat on their own; the stride only sets the flap rate.
    stride: 6,
    deathFrameSeconds: 0.08,
    hover: 14,
    shadowScale: 0.8,
  },
  boss: {
    walk: 'ogre:walk',
    flash: 'ogre:flash',
    death: 'ogre:death',
    stride: 9,
    deathFrameSeconds: 0.14,
    strike: 'ogre:stomp',
    strikeLift: OGRE_STOMP_LIFT,
    shadowScale: 2,
  },
};

/** Tower animation for a level; levels past the drawn ones reuse the highest art. */
export function towerAnimation(
  type: TowerType,
  level: number,
  kind: TowerAnimationKind,
): AnimationKey {
  const drawn = Math.min(Math.max(Math.floor(level), 1), TOWER_LEVELS.length) as TowerLevel;
  return `tower:${type}:${drawn}:${kind}`;
}

export interface ProjectileArt {
  readonly frames: AnimationKey;
  /** Turned along the flight path; round shots keep their light from the top left. */
  readonly rotates: boolean;
}

export const PROJECTILE_ART: Readonly<Record<ProjectileVisual, ProjectileArt>> = {
  arrow: { frames: 'projectile:arrow', rotates: true },
  cannonball: { frames: 'projectile:cannonball', rotates: false },
  bolt: { frames: 'projectile:bolt', rotates: false },
  venom: { frames: 'projectile:venom', rotates: false },
};

export const DECOR_KINDS = Object.keys(DECOR) as DecorKind[];
