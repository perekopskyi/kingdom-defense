import type { GridPoint } from '@kd/shared';

export interface MapConfig {
  readonly id: string;
  readonly cols: number;
  readonly rows: number;
  readonly cellSize: number;
  /** Corners of the enemy route, from spawn to base. Segments are axis-aligned. */
  readonly waypoints: readonly GridPoint[];
}

export const DEFAULT_MAP: MapConfig = {
  id: 'meadow',
  cols: 20,
  rows: 12,
  cellSize: 64,
  waypoints: [
    { col: 0, row: 2 },
    { col: 5, row: 2 },
    { col: 5, row: 8 },
    { col: 11, row: 8 },
    { col: 11, row: 3 },
    { col: 16, row: 3 },
    { col: 16, row: 9 },
    { col: 19, row: 9 },
  ],
};
