import { patch, squash } from '../compose';
import type { FrameRows } from '../pixelArt';

const BLANK = '................';

/** Bat, front view, 16×16, wings raised. */
const WINGS_UP: FrameRows = [
  BLANK,
  BLANK,
  'k..............k',
  'kk............kk',
  'kPk..........kPk',
  'kPPk.k....k.kPPk',
  '.kPPkkpkkpkkPPk.',
  '..kPkppppppkPk..',
  '...kkpekkepkk...',
  '....kppwwppk....',
  '.....kppppk.....',
  '......kkkk......',
  BLANK,
  BLANK,
  BLANK,
  BLANK,
];

const WINGS_MID: FrameRows = [
  BLANK,
  BLANK,
  BLANK,
  BLANK,
  BLANK,
  '.....k....k.....',
  '.kk..kpkkpk..kk.',
  'kPPkkppppppkkPPk',
  'kPPPkpekkepkPPPk',
  '.kPkkppwwppkkPk.',
  '..k..kppppk..k..',
  '......kkkk......',
  BLANK,
  BLANK,
  BLANK,
  BLANK,
];

const WINGS_DOWN: FrameRows = [
  BLANK,
  BLANK,
  BLANK,
  BLANK,
  BLANK,
  '.....k....k.....',
  '.....kpkkpk.....',
  '...kkppppppkk...',
  '..kPkpekkepkPk..',
  '.kPPkppwwppkPPk.',
  'kPPk.kppppk.kPPk',
  'kPk...kkkk...kPk',
  'kk............kk',
  'k..............k',
  BLANK,
  BLANK,
];

export const BAT_FLAP: readonly FrameRows[] = [WINGS_UP, WINGS_MID, WINGS_DOWN, WINGS_MID];

/** Eyes shut, wings folded down. */
const HURT = patch(WINGS_DOWN, 8, 6, 'kkkk');

export const BAT_DEATH_BODY: readonly FrameRows[] = [HURT, squash(HURT, 10)];
