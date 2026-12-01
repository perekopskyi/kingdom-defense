import { patch, squash, stack } from '../compose';
import type { FrameRows } from '../pixelArt';

/** Wolf, side view facing right, 16×16. Body rows 0–11, legs rows 12–15. */
const BODY: FrameRows = [
  '................',
  '................',
  '................',
  '...........k.k..',
  '..........kskSk.',
  'k.........kssssk',
  'kk...kkkkkssrsWk',
  '.kskksssssssskkk',
  '..ksssssssssskk.',
  '..kSssssssssWk..',
  '...kSSsssssWWk..',
  '...kSSkkkkSWk...',
];

/** Front legs reaching forward, hind legs pushing back. */
const EXTENDED: FrameRows = [
  '..kSk.....kSk...',
  '.kSk.......kSk..',
  '.kk.........kk..',
  '................',
];

const UPRIGHT: FrameRows = [
  '...kSk....kSk...',
  '...kSk....kSk...',
  '...kk.....kk....',
  '................',
];

/** All four legs gathered under the body. */
const GATHERED: FrameRows = [
  '....kSk.kSk.....',
  '....kSkkSk......',
  '....kk..kk......',
  '................',
];

const RUN_EXTENDED = stack(BODY, EXTENDED);
const RUN_UPRIGHT = stack(BODY, UPRIGHT);
// Gathered legs lift the whole body one pixel: the leap of the gallop.
const RUN_GATHERED = stack(BODY.slice(1), GATHERED, ['................']);

export const WOLF_RUN: readonly FrameRows[] = [
  RUN_EXTENDED,
  RUN_UPRIGHT,
  RUN_GATHERED,
  RUN_UPRIGHT,
];

/** Eye shut. */
const HURT = patch(RUN_UPRIGHT, 6, 12, 'k');

export const WOLF_DEATH_BODY: readonly FrameRows[] = [HURT, squash(HURT, 9)];
