import type { FrameRows } from '../pixelArt';

/** Arrow pointing right; the renderer rotates it along its flight. */
export const ARROW: readonly FrameRows[] = [['rr....k.', '.rnnnnsk', 'rr....k.']];

export const CANNONBALL: readonly FrameRows[] = [['.kk.', 'kSWk', 'kSSk', '.kk.']];

/** Magic bolt that twinkles as it flies. */
export const BOLT: readonly FrameRows[] = [
  ['..B..', '.BwB.', 'BwwwB', '.BwB.', '..B..'],
  ['B...B', '.BwB.', '..w..', '.BwB.', 'B...B'],
];

/** Wobbling drop of venom. */
export const VENOM: readonly FrameRows[] = [
  ['.xx.', 'xlxx', 'xxxx', '.GG.'],
  ['.xx.', 'xxlx', 'xxxx', '.GG.'],
];
