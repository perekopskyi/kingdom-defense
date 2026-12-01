import { patch, scale2, shift, squash, stack } from '../compose';
import type { FrameRows } from '../pixelArt';
import { POOF } from './poof';

const BLANK = '................................';

/** Ogre king (boss), side view facing right, 32×32. Crown to thighs (rows 0–23). */
const UPPER: FrameRows = [
  BLANK,
  '...........k...k...k...k........',
  '..........kyk.kyk.kyk.kyk.......',
  '..........kyykyyykyyykyyk.......',
  '..........kyyyyyyyyyyyyyk.......',
  '..........koyoyoyoyoyoyok.......',
  '.........kkkkkkkkkkkkkkkkk......',
  '.........krrrrrrrrrrrrrrrk......',
  '.........krrrrrrrrrkkkkrrk......',
  '.........kRrrrrrrrrrekkrrk......',
  '.........kRrrrrrrrrrrrrrrrk.....',
  '.........kRRrrrrrkwkkkwkrk......',
  '..........kRRrrrrrkkkkkkk.......',
  '......kkkkkkRRrrrrrrrrrkkkk.....',
  '.....kRrrrrrkRRrrrrrrrkrrrrk....',
  '....kRrrrrrrrkttttttttkrrrrrk...',
  '....kRrrkRrrrkttTTTTttkrrkrrk...',
  '...kRrrk.kRrrkttttttttkrk.krrk..',
  '...kRrk..kRrrkttttttttkk..krrk..',
  '...kRrk..kNNNNNNNNNNNNNk..kRrk..',
  '...kkkk..knnnnnnnnnnnnnk..kkkk..',
  '.........knnnnnNnnnnnnnk........',
  '..........knnnnNnnnnnnk.........',
  '..........kRrrrk.kRrrrk.........',
];

/** Striding legs (rows 24–31); `back` and `front` fill the far and near leg. */
function stride(back: string, front: string): string[] {
  const b = `kR${back.repeat(3)}k`;
  const f = `kR${front.repeat(3)}k`;
  return [
    `.........${b}...${f}........`,
    `........${b}.....${f}.......`,
    `........${b.slice(0, 4)}k.......${f.slice(0, 4)}k.......`,
    `.......${b.slice(0, 4)}k.........${f.slice(0, 4)}k......`,
    `.......${b.slice(0, 4)}k.........${f.slice(0, 4)}k......`,
    '......kNNNNk........kNNNNNk.....',
    '......kkkkkk........kkkkkkkk....',
    BLANK,
  ];
}

/** Legs together (6 rows); the heavy body sinks one row as it passes. */
const PASSING: FrameRows = [
  '..........kRRRRkkRrrrk..........',
  '...........kRRRkkRrrk...........',
  '...........kRRRkkRrrk...........',
  '...........kRRRkkRrrk...........',
  '..........kNNNNkkNNNNNk.........',
  '..........kkkkkkkkkkkkk.........',
];

const STRIDE_A = stack(UPPER, stride('R', 'r'));
const STRIDE_B = stack(UPPER, stride('r', 'R'));
const PASSING_FRAME = stack([BLANK], UPPER, PASSING, [BLANK]);

export const OGRE_WALK: readonly FrameRows[] = [STRIDE_A, PASSING_FRAME, STRIDE_B, PASSING_FRAME];

/** Jumps and slams the ground when it reaches the castle. */
export const OGRE_STOMP: readonly FrameRows[] = [
  shift(STRIDE_A, 2),
  shift(STRIDE_A, 3),
  squash(STRIDE_A, 28),
];

/** Eye shut, mouth open. */
const HURT = patch(patch(STRIDE_A, 9, 20, 'kkk'), 11, 18, 'kRRRRRk');

export const OGRE_DEATH: readonly FrameRows[] = [
  HURT,
  HURT,
  squash(HURT, 26),
  squash(HURT, 18),
  scale2(POOF[0]!),
  scale2(POOF[1]!),
];
