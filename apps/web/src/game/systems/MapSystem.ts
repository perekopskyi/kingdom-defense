import type { GridPoint } from '@kd/shared';
import type { MapConfig } from '../config/map';
import type { Position } from '../components/Position';
import { Path } from '../core/Path';

/** Grid, enemy route and buildable-cell rules. Pure data; no per-step update. */
export class MapSystem {
  readonly path: Path;
  private readonly pathCells = new Set<number>();
  private readonly occupied = new Map<number, number>();

  constructor(readonly config: MapConfig) {
    const { waypoints } = config;
    if (waypoints.length < 2) throw new Error('A map needs at least two waypoints');
    for (const p of waypoints) {
      if (!this.isInBounds(p)) throw new Error(`Waypoint out of bounds: ${p.col},${p.row}`);
    }
    for (let i = 1; i < waypoints.length; i++) {
      const a = waypoints[i - 1]!;
      const b = waypoints[i]!;
      if (a.col !== b.col && a.row !== b.row) {
        throw new Error(`Path segment ${i} is not axis-aligned`);
      }
      const dc = Math.sign(b.col - a.col);
      const dr = Math.sign(b.row - a.row);
      for (let col = a.col, row = a.row; ; col += dc, row += dr) {
        this.pathCells.add(this.key({ col, row }));
        if (col === b.col && row === b.row) break;
      }
    }
    this.path = new Path(waypoints.map((p) => this.cellCenter(p)));
  }

  get cols(): number {
    return this.config.cols;
  }

  get rows(): number {
    return this.config.rows;
  }

  get cellSize(): number {
    return this.config.cellSize;
  }

  get width(): number {
    return this.config.cols * this.config.cellSize;
  }

  get height(): number {
    return this.config.rows * this.config.cellSize;
  }

  isInBounds(cell: GridPoint): boolean {
    return (
      Number.isInteger(cell.col) &&
      Number.isInteger(cell.row) &&
      cell.col >= 0 &&
      cell.row >= 0 &&
      cell.col < this.config.cols &&
      cell.row < this.config.rows
    );
  }

  isPathCell(cell: GridPoint): boolean {
    return this.isInBounds(cell) && this.pathCells.has(this.key(cell));
  }

  isOccupied(cell: GridPoint): boolean {
    return this.occupied.has(this.key(cell));
  }

  /** Id of the tower standing on the cell, if any. */
  occupantAt(cell: GridPoint): number | undefined {
    return this.occupied.get(this.key(cell));
  }

  isBuildable(cell: GridPoint): boolean {
    return this.isInBounds(cell) && !this.isPathCell(cell) && !this.isOccupied(cell);
  }

  occupy(cell: GridPoint, entityId: number): void {
    if (!this.isBuildable(cell)) throw new Error(`Cell ${cell.col},${cell.row} is not buildable`);
    this.occupied.set(this.key(cell), entityId);
  }

  release(cell: GridPoint): void {
    this.occupied.delete(this.key(cell));
  }

  clearOccupied(): void {
    this.occupied.clear();
  }

  cellCenter(cell: GridPoint): Position {
    const size = this.config.cellSize;
    return { x: (cell.col + 0.5) * size, y: (cell.row + 0.5) * size };
  }

  /** Cell under a world-space point, or null outside the map. */
  worldToCell(x: number, y: number): GridPoint | null {
    const size = this.config.cellSize;
    const cell = { col: Math.floor(x / size), row: Math.floor(y / size) };
    return this.isInBounds(cell) ? cell : null;
  }

  private key(cell: GridPoint): number {
    return cell.row * this.config.cols + cell.col;
  }
}
