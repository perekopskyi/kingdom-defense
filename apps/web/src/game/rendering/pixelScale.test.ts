import { describe, expect, it } from 'vitest';
import { pixelPerfectScale } from './pixelScale';

describe('pixelPerfectScale', () => {
  it('snaps so one art pixel covers whole device pixels', () => {
    // 0.89 × 4 × 2 = 7.12 device px per art pixel → 7.
    expect(pixelPerfectScale(0.89, 2)).toBe(7 / 8);
    expect(pixelPerfectScale(1.3, 1)).toBe(5 / 4);
  });

  it('keeps an already whole scale', () => {
    expect(pixelPerfectScale(1, 1)).toBe(1);
  });

  it('keeps the fractional scale when snapping would shrink the map too much', () => {
    // 0.89 × 4 = 3.56 → 3 would lose 16% of the screen.
    expect(pixelPerfectScale(0.89, 1)).toBe(0.89);
    // Below one device pixel per art pixel there is nothing to snap to.
    expect(pixelPerfectScale(0.2, 1)).toBe(0.2);
  });
});
