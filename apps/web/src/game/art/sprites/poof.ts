import type { FrameRows } from '../pixelArt';

const BLANK = '................';

/** Puff of smoke shared by every small enemy's death, 16×16. */
export const POOF: readonly FrameRows[] = [
  [
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    '.....ww..ww.....',
    '...wwWWwwWWw....',
    '..wWWwwwwwwWww..',
    '.wWwwwwwwwwwwWw.',
    '.wWwwwwwwwwwwWw.',
    '..wWwwwwwwwwWWw.',
    '...wWWwwwwWWw...',
    '.....wwWWww.....',
    BLANK,
    BLANK,
    BLANK,
    BLANK,
  ],
  [
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    BLANK,
    '......ww........',
    '.....wWWw..w....',
    '....wWwwWw.ww...',
    '.....wWWw.......',
    '......ww........',
    BLANK,
    BLANK,
    BLANK,
    BLANK,
  ],
];
