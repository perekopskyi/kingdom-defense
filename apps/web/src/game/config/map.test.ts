import { describe, expect, it } from 'vitest';
import { DEFAULT_MAP } from './map';

describe('DEFAULT_MAP', () => {
  it('matches the specified 20 x 12 grid of 64 px cells', () => {
    expect(DEFAULT_MAP).toMatchObject({ cols: 20, rows: 12, cellSize: 64 });
  });

  it('has an in-bounds route made of axis-aligned segments', () => {
    const { waypoints, cols, rows } = DEFAULT_MAP;
    expect(waypoints.length).toBeGreaterThanOrEqual(2);
    for (const p of waypoints) {
      expect(p.col).toBeGreaterThanOrEqual(0);
      expect(p.col).toBeLessThan(cols);
      expect(p.row).toBeGreaterThanOrEqual(0);
      expect(p.row).toBeLessThan(rows);
    }
    for (let i = 1; i < waypoints.length; i++) {
      const a = waypoints[i - 1]!;
      const b = waypoints[i]!;
      expect(a.col === b.col || a.row === b.row).toBe(true);
    }
  });
});
