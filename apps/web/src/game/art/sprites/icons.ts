import type { FrameRows } from '../pixelArt';

/** 8×8 interface icons, drawn with the game palette so the HUD matches the map. */
export const ICONS = {
  coin: [
    '..kkkk..',
    '.kyyyyk.',
    'kyeyyyok',
    'kyeyyyok',
    'kyyyyyok',
    'kyyyyook',
    '.kooook.',
    '..kkkk..',
  ],
  heart: [
    '.kk.kk..',
    'krrkrrk.',
    'kerrrrk.',
    'krrrrrk.',
    '.krrrk..',
    '..krk...',
    '...k....',
    '........',
  ],
  wave: [
    'k.......',
    'krrrr...',
    'krrrrrr.',
    'krrrr...',
    'k.......',
    'k.......',
    'k.......',
    'kk......',
  ],
  skull: [
    '.kkkkk..',
    'kwwwwwk.',
    'kwkwkwk.',
    'kwwwwwk.',
    '.kwkwk..',
    '.kkkkk..',
    '........',
    '........',
  ],
} as const satisfies Record<string, FrameRows>;

export type IconName = keyof typeof ICONS;
