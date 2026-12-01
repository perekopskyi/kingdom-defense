import { patch, squash, stack } from '../compose';
import type { FrameRows } from '../pixelArt';

/**
 * Goblin, side view facing right, 16×16. The smallest enemy: about 10×11 pixels, so it reads
 * as a minion next to the 32×32 boss. Ears, head, tunic and arms (rows 0–12).
 */
const UPPER: FrameRows = [
  '................',
  '................',
  '................',
  '................',
  '...k..kkkk..k...',
  '...klkllllklk...',
  '....kllllllk....',
  '....kllekllk....',
  '....kGlkwkGk....',
  '.....kkkkkk.....',
  '....knnNNnnk....',
  '...klknNNnklk...',
  '....kknnnnkk....',
];

/** Near leg (l) in front, far leg (G) behind. */
const STRIDE_A: FrameRows = ['.....kGk.klk....', '....kGk...klk...', '....kk....kkk...'];

/** Near leg behind, far leg in front. */
const STRIDE_B: FrameRows = ['.....klk.kGk....', '....klk...kGk...', '....kkk....kk...'];

/** Legs together; the body rises one pixel, so these are four rows. */
const PASSING: FrameRows = [
  '......kGklk.....',
  '......kGklk.....',
  '......kGklk.....',
  '.....kkkkkkk....',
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
const HURT = patch(patch(STRIDE_FRAME_A, 7, 7, 'kk'), 8, 7, 'kRk');

/** The last two frames are the shared puff of smoke. */
export const GOBLIN_DEATH_BODY: readonly FrameRows[] = [HURT, squash(HURT, 10)];
