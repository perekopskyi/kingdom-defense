import { patch, squash, stack } from '../compose';
import type { FrameRows } from '../pixelArt';

/** Goblin, side view facing right, 16×16. Head, tunic and arms (rows 0–12). */
const UPPER: FrameRows = [
  '................',
  '................',
  '......kkkk......',
  'kk..kkllllkk..kk',
  'kGkkllllllllkklk',
  '.kGGllllllllllk.',
  '..kkGllllekllk..',
  '...kGllllllllk..',
  '...kGGllkwkGk...',
  '....kkkkkkkk....',
  '...knnNnnnnk....',
  '..klknnnnnnklk..',
  '...kknNNNNnkk...',
];

/** Near leg (l) in front, far leg (G) behind. */
const STRIDE_A: FrameRows = ['....kGk..klk....', '...kGk....klk...', '...kk......kkk..'];

/** Near leg behind, far leg in front. */
const STRIDE_B: FrameRows = ['....klk..kGk....', '...klk....kGk...', '...kkk.....kk...'];

/** Legs together; the body rises one pixel, so these are four rows. */
const PASSING: FrameRows = [
  '.....kGklk......',
  '.....kGklk......',
  '.....kGklk......',
  '....kkkkkkk.....',
];

const STRIDE_FRAME_A = stack(UPPER, STRIDE_A);
const PASSING_FRAME = stack(UPPER.slice(1), PASSING);
const STRIDE_FRAME_B = stack(UPPER, STRIDE_B);

export const GOBLIN_WALK: readonly FrameRows[] = [
  STRIDE_FRAME_A,
  PASSING_FRAME,
  STRIDE_FRAME_B,
  PASSING_FRAME,
];

/** Eye shut, mouth open. */
const HURT = patch(patch(STRIDE_FRAME_A, 6, 9, 'kk'), 8, 8, 'kRk');

/** The last two frames are the shared puff of smoke. */
export const GOBLIN_DEATH_BODY: readonly FrameRows[] = [HURT, squash(HURT, 10)];
