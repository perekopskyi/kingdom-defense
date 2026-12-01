import type { Palette } from './pixelArt';

/**
 * The one palette every sprite draws from, so the whole game reads as a single style.
 * Keys are the characters used in sprite rows; '.' is transparent.
 */
export const PALETTE = {
  // Neutrals
  k: 0x1e140c, // outline
  K: 0x3a3138, // dark grey
  S: 0x55525a, // stone dark
  s: 0x7d7a80, // stone
  W: 0xb9b2a8, // light grey
  w: 0xf3eedf, // white
  // Earth
  N: 0x4a3020, // dark brown
  n: 0x7a5232, // brown
  t: 0xc8a96a, // tan
  T: 0xe8d3a0, // light tan
  // Greens
  g: 0x2f5a2a, // dark green
  G: 0x4f8a3a, // green
  l: 0x8cc45a, // light green
  x: 0x9dff5a, // poison
  // Warm
  R: 0x7a2020, // dark red
  r: 0xc0392b, // red
  o: 0xe08a3a, // orange
  y: 0xffd76a, // gold
  e: 0xfff2a8, // eye / highlight
  // Cool
  b: 0x3d6fb0, // blue
  B: 0x9fc2ff, // light blue
  p: 0x5a3d8a, // purple
  P: 0x9a72d0, // light purple
} as const satisfies Palette;

/** Every art pixel is drawn as a PIXEL_SCALE × PIXEL_SCALE block of world pixels. */
export const PIXEL_SCALE = 4;
