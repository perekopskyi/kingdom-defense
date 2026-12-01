import { patch, squash, stack } from '../compose';
import type { FrameRows } from '../pixelArt';

/** Armoured orc, side view facing right, 16×16. Helmet, body and arms (rows 0–12). */
const UPPER: FrameRows = [
  '................',
  '.....kkkkkk.....',
  '....kWsssssk....',
  '...ksssssssSk...',
  '...kkkkkkkkkk...',
  '...kGGGGGrkGk...',
  '...kGGGGGGGGk...',
  '...kGGwkwGGk....',
  '.kkkkkkkkkkkkkk.',
  'kssSkssssssksSsk',
  'kSSkGkSSSSkGkSSk',
  '..kGksssssskGk..',
  '...kkNNNNNNkk...',
];

const STRIDE_A: FrameRows = ['...kSSk.kSSk....', '...kSSk..kSSk...', '..kkkk...kkkk...'];
const STRIDE_B: FrameRows = ['....kSSk.kSSk...', '...kSSk...kSSk..', '...kkkk...kkkk..'];

/** Legs together; a heavy walker sinks one pixel as it passes. */
const PASSING: FrameRows = ['....kSSkSSk.....', '...kkkkkkkk.....'];

const PASSING_FRAME = stack(['................'], UPPER, PASSING);

export const ORC_WALK: readonly FrameRows[] = [
  stack(UPPER, STRIDE_A),
  PASSING_FRAME,
  stack(UPPER, STRIDE_B),
  PASSING_FRAME,
];

/** Eye shut. */
const HURT = patch(stack(UPPER, STRIDE_A), 5, 9, 'k');

export const ORC_DEATH_BODY: readonly FrameRows[] = [HURT, squash(HURT, 10)];
