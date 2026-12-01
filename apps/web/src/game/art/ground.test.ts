import { describe, expect, it } from 'vitest';
import { EDGE } from './sprites/map';
import { decorLayout, edgeMask, groundRows, type GroundLayout } from './ground';
import { seededRandom } from './random';
import { DECOR } from './sprites/map';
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

describe('decorLayout', () => {
  /** 12×12 map with a winding-free path along row 5. */
  const MAP: GroundLayout = {
    cols: 12,
    rows: 12,
    isPath: (c) => c.row === 5,
    isInBounds: (c) => c.col >= 0 && c.row >= 0 && c.col < 12 && c.row < 12,
  };

  it('is the same for the same seed', () => {
    expect(decorLayout(MAP, seededRandom(7))).toEqual(decorLayout(MAP, seededRandom(7)));
  });

  it('keeps props on grass, tree crowns off the path and art inside its cell', () => {
    for (let seed = 0; seed < 40; seed++) {
      for (const prop of decorLayout(MAP, seededRandom(seed))) {
        expect(MAP.isPath(prop.cell)).toBe(false);
        if (prop.kind === 'tree') {
          const above = { col: prop.cell.col, row: prop.cell.row - 1 };
          expect(MAP.isInBounds(above) && !MAP.isPath(above)).toBe(true);
          continue;
        }
        const rows = DECOR[prop.kind].map((row) =>
          prop.mirrored ? [...row].reverse().join('') : row,
        );
        rows.forEach((row, y) =>
          [...row].forEach((char, x) => {
            if (char === '.') return;
            expect(x + prop.dx).toBeGreaterThanOrEqual(0);
            expect(x + prop.dx).toBeLessThan(16);
            expect(y + prop.dy).toBeGreaterThanOrEqual(0);
            expect(y + prop.dy).toBeLessThan(16);
          }),
        );
      }
    }
  });
});
