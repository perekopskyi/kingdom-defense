import { describe, expect, it } from 'vitest';
import { EDGE } from './sprites/map';
import { edgeMask, groundRows, type GroundLayout } from './ground';
import { decodeFrame } from './pixelArt';
import { PALETTE } from './palette';

/** 3×3 map with a vertical path down the middle column. */
const LAYOUT: GroundLayout = {
  cols: 3,
  rows: 3,
  isPath: (c) => c.col === 1,
  isInBounds: (c) => c.col >= 0 && c.row >= 0 && c.col < 3 && c.row < 3,
};

describe('edgeMask', () => {
  it('edges a path cell on every grass side, not on path or off-map sides', () => {
    expect(edgeMask({ col: 1, row: 1 }, LAYOUT)).toBe(EDGE.left | EDGE.right);
    // The path runs off the top of the map: no edge there.
    expect(edgeMask({ col: 1, row: 0 }, LAYOUT)).toBe(EDGE.left | EDGE.right);
  });
});

describe('groundRows', () => {
  it('builds one 16-pixel tile per cell that decodes with the game palette', () => {
    const rows = groundRows(LAYOUT, () => 0.5);
    expect(rows).toHaveLength(48);
    expect(rows.every((row) => row.length === 48)).toBe(true);
    expect(() => decodeFrame(rows, PALETTE)).not.toThrow();
    // Path tiles are earth, grass tiles are green, at a pixel clear of the edges.
    expect(rows[8]![24]).toMatch(/[tTnWN]/);
    expect(rows[8]![8]).toMatch(/[Gglx]/);
  });
});
