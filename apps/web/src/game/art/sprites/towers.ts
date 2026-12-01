import type { TowerType } from '../../config/towers';
import { patch, shift, stack } from '../compose';
import type { FrameRows } from '../pixelArt';

/**
 * Towers are 16×20: a 16×10 top that says what the tower does (and animates) on a
 * 16×10 base that says its level. Stacking them keeps 24 animations to a few drawings.
 */

const BLANK = '................';

const WOOD_BASE: FrameRows = [
  '..kkkkkkkkkkkk..',
  '..knnnnnnnnnnk..',
  '..kNNNNNNNNNNk..',
  '...knNknnkNnk...',
  '...knNknnkNnk...',
  '...knNknnkNnk...',
  '...knNknnkNnk...',
  '..kknNknnkNnkk..',
  '.kNNNNNNNNNNNNk.',
  '.kkkkkkkkkkkkkk.',
];

const STONE_BASE: FrameRows = [
  '.kkkkkkkkkkkkkk.',
  '.kWWWWWWWWWWWWk.',
  '..kssSssssSssk..',
  '..kssssskksssk..',
  '..kSsssskkssSk..',
  '..kssSssssSssk..',
  '..kssssssssssk..',
  '..kSssSssSssSk..',
  '.kssssssssssssk.',
  '.kkkkkkkkkkkkkk.',
];

/** Stone with a gold rim, red banners and a lit window. */
const ROYAL_BASE: FrameRows = [
  '.kkkkkkkkkkkkkk.',
  '.kyoyoyoyoyoyok.',
  '..krsSssssSsrk..',
  '..krsssskyssrk..',
  '..krsssskyssrk..',
  '..kRsSssssSsRk..',
  '..kssssssssssk..',
  '..kSssSssSssSk..',
  '.kssssssssssssk.',
  '.kkkkkkkkkkkkkk.',
];

/** Index 0 is level 1. */
const BASES: readonly FrameRows[] = [WOOD_BASE, STONE_BASE, ROYAL_BASE];

interface Top {
  readonly idle: readonly [FrameRows, FrameRows];
  /** The muzzle-flash frame of a shot. */
  readonly flash: FrameRows;
}

/** Hooded archer with a bow, facing right. */
const ARCHER: FrameRows = [
  BLANK,
  '......kkk...kk..',
  '.....kGGGk..knk.',
  '.....kGTek..kwnk',
  '......kkk...kwnk',
  '.....kGGGkkkkwnk',
  '.....kGGGk..kwnk',
  '.....kGGGk..knk.',
  '.....kNkNk...kk.',
  BLANK,
];

/** Bronze-bound cannon pointing right. */
const CANNON: FrameRows = [
  BLANK,
  BLANK,
  BLANK,
  '......kkkk......',
  '.....kSSSSkkkkk.',
  '....kSsWssSSSSKk',
  '....kSsssssssSKk',
  '....kKSSSSkkkkk.',
  '...knnnnnnk.....',
  '...kNkkkkNk.....',
];

/** Floating crystal over a small altar. */
const CRYSTAL: FrameRows = [
  '.......kk.......',
  '......kBBk......',
  '.....kBwBBk.....',
  '.....kBBBbk.....',
  '......kBbk......',
  '.......kk.......',
  BLANK,
  '......kppk......',
  '.....kpPPpk.....',
  '....kkkkkkkk....',
];

/** Cauldron of bubbling venom. */
const CAULDRON: FrameRows = [
  BLANK,
  BLANK,
  BLANK,
  '......x.........',
  '....kkkkkkkk....',
  '...kxxlxxxlxk...',
  '...kKKKKKKKKk...',
  '....kKKKKKKk....',
  '.....kKKKKk.....',
  '....kk....kk....',
];

const TOPS: Readonly<Record<TowerType, Top>> = {
  archer: {
    // Breathing: the hood dips a pixel.
    idle: [ARCHER, patch(patch(ARCHER, 1, 6, '...'), 2, 5, '.kkk.')],
    // String snaps forward, arrow glint at the bow.
    flash: patch(patch(ARCHER, 4, 13, 'e'), 5, 13, 'e'),
  },
  cannon: {
    // A wisp of smoke curls from the muzzle.
    idle: [CANNON, patch(CANNON, 3, 14, 'W')],
    flash: patch(patch(CANNON, 5, 14, 'ye'), 6, 14, 'ye'),
  },
  mage: {
    // The crystal bobs on its altar.
    idle: [CRYSTAL, stack(shift(CRYSTAL.slice(0, 7), -1), CRYSTAL.slice(7))],
    flash: CRYSTAL.map((row) => row.replace(/[Bb]/g, 'w')),
  },
  poison: {
    // A bubble rises and pops somewhere else.
    idle: [CAULDRON, patch(patch(CAULDRON, 3, 6, '.'), 2, 9, 'x')],
    flash: patch(patch(CAULDRON, 2, 5, 'x.x'), 3, 6, 'xx'),
  },
};

/** Stacks a 16×10 top on the base for `level`. */
function tower(top: FrameRows, level: number): string[] {
  const base = BASES[level - 1];
  if (!base) throw new Error(`No tower base for level ${level}`);
  return stack(top, base);
}

export const TOWER_LEVELS = [1, 2, 3] as const;
export type TowerLevel = (typeof TOWER_LEVELS)[number];

/** Two idle frames, swapped slowly. */
export function towerIdle(type: TowerType, level: TowerLevel): FrameRows[] {
  return TOPS[type].idle.map((top) => tower(top, level));
}

/** The tower rises out of the ground row by row, for building and upgrading. */
export function towerBuild(type: TowerType, level: TowerLevel): FrameRows[] {
  const full = tower(TOPS[type].idle[0], level);
  return [5, 10, 15, 20].map((visible) => [
    ...Array<string>(full.length - visible).fill(BLANK),
    ...full.slice(full.length - visible),
  ]);
}

/** Recoil (top sinks a pixel into the base), flash, settle. */
export function towerShot(type: TowerType, level: TowerLevel): FrameRows[] {
  const { idle, flash } = TOPS[type];
  return [tower(shift(idle[0], -1), level), tower(flash, level), tower(idle[0], level)];
}
