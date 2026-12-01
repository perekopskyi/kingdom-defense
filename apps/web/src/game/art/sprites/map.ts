import { overlay, patch, rotate } from '../compose';
import type { FrameRows } from '../pixelArt';
import { seededRandom } from '../random';

/** Map tiles are 16×16, one per cell; tall props (trees, castle) rise into the cell above. */
const SIZE = 16;
const BLANK = '.'.repeat(SIZE);

function fill(char: string): string[] {
  return Array<string>(SIZE).fill(char.repeat(SIZE));
}

/** Scatters `count` specks of the given characters over `rows`. */
function speckle(rows: string[], seed: number, count: number, chars: string): string[] {
  const random = seededRandom(seed);
  let out = rows;
  for (let i = 0; i < count; i++) {
    const x = Math.floor(random() * SIZE);
    const y = Math.floor(random() * SIZE);
    out = patch(out, y, x, chars[Math.floor(random() * chars.length)]!);
  }
  return out;
}

/** Little upside-down V of grass blades. */
function tufts(rows: string[], seed: number, count: number): string[] {
  const random = seededRandom(seed);
  let out = rows;
  for (let i = 0; i < count; i++) {
    const x = 1 + Math.floor(random() * (SIZE - 2));
    const y = Math.floor(random() * (SIZE - 1));
    out = patch(patch(out, y, x, 'l'), y + 1, x - 1, 'g.g'.replace('.', out[y + 1]![x]!));
  }
  return out;
}

export const GRASS_VARIANTS = 3;

export function grassTile(variant: number): string[] {
  return tufts(speckle(fill('G'), 101 + variant * 7, 12, 'llg'), 211 + variant * 13, 2);
}

export const PATH_VARIANTS = 2;

/** Packed earth with pebbles. */
function pathBase(variant: number): string[] {
  return speckle(speckle(fill('t'), 307 + variant * 11, 26, 'TTn'), 401 + variant * 17, 3, 'WN');
}

/** Grass spilling over the path's top edge; rotated for the other three sides. */
const EDGE_TOP: FrameRows = [
  'GGGGGGGGGGGGGGGG',
  'GgGGgGGGgGgGGGgG',
  'n.gn..ng.n..gn.n',
  '.n..n...n.n...n.',
  ...Array<string>(12).fill(BLANK),
];

/** Bit per side whose neighbour is grass: the path gets a grass edge there. */
export const EDGE = { top: 1, right: 2, bottom: 4, left: 8 } as const;

/** A path tile with grass edges on every side set in `mask` (see EDGE). */
export function pathTile(mask: number, variant: number): string[] {
  let tile = pathBase(variant);
  let edge: FrameRows = EDGE_TOP;
  for (const bit of [EDGE.top, EDGE.right, EDGE.bottom, EDGE.left]) {
    if (mask & bit) tile = overlay(tile, edge);
    edge = rotate(edge);
  }
  return tile;
}

/** Small props drawn over grass; each is a full 16×16 tile with a transparent background. */
export const DECOR: Readonly<
  Record<'flowers' | 'daisies' | 'rock' | 'bush' | 'mushroom', FrameRows>
> = {
  flowers: [
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    '....y...........',
    '...yey.....r....',
    '....y.....rer...',
    '....G......r....',
    '....G......G....',
    '...........G....',
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
  ],
  daisies: [
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    '.........w......',
    '..w.....wyw.....',
    '.wyw.....w......',
    '..w......G......',
    '..G.............',
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
  ],
  rock: [
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    '......kkkk......',
    '.....kWsssk.....',
    '....kWsssssk....',
    '....kssssSSk....',
    '.....kkkkkk.....',
    BLANK,
    BLANK,
    BLANK,
  ],
  bush: [
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    '......kkk.......',
    '....kkGlGkk.....',
    '...kGlGGGGGk....',
    '...kGGGGgGGk....',
    '....kgGGGgk.....',
    '.....kkkkk......',
    BLANK,
    BLANK,
    BLANK,
    BLANK,
  ],
  mushroom: [
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    '.....kkk........',
    '....krwrk.......',
    '....kkkkk.......',
    '.....kTk........',
    '.....kkk........',
    BLANK,
    BLANK,
    BLANK,
  ],
};

/** Tree, 16×24: the trunk stands in its cell and the crown rises into the cell above. */
export const TREE: FrameRows = [
  BLANK,
  BLANK,
  BLANK,
  BLANK,
  '......kkkk......',
  '....kkllGGkk....',
  '...klllGGGGGk...',
  '..kllGGGGGGGgk..',
  '..klGGGGGlGGgk..',
  '.klGGGGGGGGGGgk.',
  '.klGGlGGGGGGggk.',
  '.kGGGGGGGGlGGgk.',
  '.kGGGGGGGGGGggk.',
  '.kgGGGlGGGGGggk.',
  '..kgGGGGGGGggk..',
  '..kggGGGGGgggk..',
  '...kkggggggkk...',
  '.....kkkkkk.....',
  '......knNk......',
  '......knNk......',
  '......knNk......',
  '.....kknNkk.....',
  '....kNnnnNNk....',
  BLANK,
];

/** Rocky cave the enemies come out of; the torch flickers between two frames. */
const CAVE: FrameRows = [
  BLANK,
  BLANK,
  '....kkkkkkkk....',
  '...ksWssssSsk...',
  '..ksWsssssssSk..',
  '.ksssskkkkssSsk.',
  '.kssskKKKKkssSk.',
  'kSsskKKKKKKkssSk',
  'ksSskKKKKKKksSsk',
  'kssskKKKKKKkssSk',
  'kSsskKKKKKKksssk',
  'ksSskKKKKKKkSssk',
  'kkkkkKKKKKKkkkkk',
  '....tTKKKKTt....',
  BLANK,
  BLANK,
];

export const CAVE_FRAMES: readonly FrameRows[] = [
  patch(patch(CAVE, 4, 2, 'y'), 5, 2, 'o'),
  patch(patch(CAVE, 4, 2, 'o'), 5, 2, 'y'),
];

/** Castle the enemies march on, 16×24; its banner waves between two frames. */
const CASTLE_BODY: FrameRows = [
  'kkk.kkk..kkk.kkk',
  'kWk.kWk..kWk.kWk',
  'kWkkkWkkkkWkkkWk',
  'kWWWWWWWWWWWWWWk',
  'kssSssssssssSssk',
  'ksskyksssskykssk',
  'ksskyksSsskykssk',
  'kssskkssssskkssk',
  'kSssssssssssssSk',
  'kssSsssssssSsssk',
  'kssssskkkksssssk',
  'ksSsskNNNNksSssk',
  'ksssskNnnNkssssk',
  'kSsssknNNnksssSk',
  'ksssskNnnNkssssk',
  'ksSsskNnnNksSssk',
  'kssssknNNnkssssk',
  'kkkkkkkkkkkkkkkk',
];

const FLAG_A: FrameRows = [
  '........k.......',
  '........krrr....',
  '........krrrrr..',
  '........krrr....',
  '........k.......',
  '........k.......',
];

const FLAG_B: FrameRows = [
  '........k.......',
  '........krrrr...',
  '........krrr....',
  '........krrrr...',
  '........k.......',
  '........k.......',
];

export const CASTLE_FRAMES: readonly FrameRows[] = [
  [...FLAG_A, ...CASTLE_BODY],
  [...FLAG_B, ...CASTLE_BODY],
];
