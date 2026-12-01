import { PIXEL_SCALE } from '../art/palette';

/** Largest share of the screen given up to keep art pixels an even size. */
const MAX_SNAP_LOSS = 0.12;

/**
 * Rounds `scale` down so one art pixel (PIXEL_SCALE world pixels) is a whole number of
 * device pixels. Uneven pixel widths make moving sprites shimmer. When snapping would
 * shrink the map by more than MAX_SNAP_LOSS, the fractional scale is kept instead.
 */
export function pixelPerfectScale(scale: number, resolution: number): number {
  const unit = PIXEL_SCALE * resolution;
  const snapped = Math.floor(scale * unit) / unit;
  return snapped > 0 && snapped >= scale * (1 - MAX_SNAP_LOSS) ? snapped : scale;
}
