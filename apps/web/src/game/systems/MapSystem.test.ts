import { describe, expect, it } from 'vitest';
import { MapSystem } from './MapSystem';
import type { MapConfig } from '../config/map';
import { DEFAULT_MAP } from '../config/map';

const small: MapConfig = {
  id: 'test',
  cols: 5,
  rows: 4,
  cellSize: 10,
  waypoints: [
    { col: 0, row: 1 },
    { col: 3, row: 1 },
    { col: 3, row: 3 },
  ],
};

describe('MapSystem', () => {
  it('marks every cell between waypoints as path', () => {
    const map = new MapSystem(small);
    for (const col of [0, 1, 2, 3]) expect(map.isPathCell({ col, row: 1 })).toBe(true);
    expect(map.isPathCell({ col: 3, row: 2 })).toBe(true);
    expect(map.isPathCell({ col: 3, row: 3 })).toBe(true);
    expect(map.isPathCell({ col: 4, row: 1 })).toBe(false);
    expect(map.isPathCell({ col: 0, row: 0 })).toBe(false);
  });

  it('builds a world-space path through cell centres', () => {
    const map = new MapSystem(small);
    expect(map.path.start).toEqual({ x: 5, y: 15 });
    expect(map.path.end).toEqual({ x: 35, y: 35 });
    expect(map.path.length).toBe(50);
  });

  it('allows building only on free, in-bounds, non-path cells', () => {
    const map = new MapSystem(small);
    expect(map.isBuildable({ col: 0, row: 0 })).toBe(true);
    expect(map.isBuildable({ col: 1, row: 1 })).toBe(false);
    expect(map.isBuildable({ col: -1, row: 0 })).toBe(false);
    expect(map.isBuildable({ col: 5, row: 0 })).toBe(false);
    expect(map.isBuildable({ col: 0.5, row: 0 })).toBe(false);
  });

  it('tracks occupied cells', () => {
    const map = new MapSystem(small);
    map.occupy({ col: 0, row: 0 }, 7);
    expect(map.isBuildable({ col: 0, row: 0 })).toBe(false);
    expect(map.occupantAt({ col: 0, row: 0 })).toBe(7);
    expect(() => map.occupy({ col: 0, row: 0 }, 8)).toThrow();
    map.release({ col: 0, row: 0 });
    expect(map.isBuildable({ col: 0, row: 0 })).toBe(true);
  });

  it('converts world points to cells', () => {
    const map = new MapSystem(small);
    expect(map.worldToCell(12, 39)).toEqual({ col: 1, row: 3 });
    expect(map.worldToCell(-1, 5)).toBeNull();
    expect(map.worldToCell(50, 5)).toBeNull();
  });

  it('rejects diagonal segments and out-of-bounds waypoints', () => {
    expect(
      () =>
        new MapSystem({
          ...small,
          waypoints: [
            { col: 0, row: 0 },
            { col: 1, row: 1 },
          ],
        }),
    ).toThrow(/axis-aligned/);
    expect(
      () =>
        new MapSystem({
          ...small,
          waypoints: [
            { col: 0, row: 0 },
            { col: 9, row: 0 },
          ],
        }),
    ).toThrow(/out of bounds/);
  });

  it('accepts the default map', () => {
    expect(() => new MapSystem(DEFAULT_MAP)).not.toThrow();
  });
});
