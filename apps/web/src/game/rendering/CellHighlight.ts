import { Graphics, Rectangle, type Container, type FederatedPointerEvent } from 'pixi.js';
import type { GridPoint } from '@kd/shared';
import type { MapSystem } from '../systems/MapSystem';

export type CellClickHandler = (cell: GridPoint) => void;

/**
 * Pointer input over the map: highlights the hovered cell (green when buildable)
 * and reports clicks in grid coordinates. Redraws only when the hovered cell changes.
 */
export class CellHighlight {
  private readonly graphics = new Graphics({ label: 'cell-highlight' });
  private hovered: GridPoint | null = null;
  onCellClick: CellClickHandler | null = null;

  constructor(
    private readonly map: MapSystem,
    private readonly world: Container,
    inputLayer: Container,
    overlay: Container,
  ) {
    overlay.addChild(this.graphics);
    inputLayer.eventMode = 'static';
    inputLayer.cursor = 'pointer';
    inputLayer.hitArea = new Rectangle(0, 0, map.width, map.height);
    inputLayer.on('pointermove', this.onMove);
    inputLayer.on('pointerleave', this.onLeave);
    inputLayer.on('pointertap', this.onTap);
  }

  /** Re-evaluates buildability, e.g. after a tower was placed. */
  refresh(): void {
    this.draw(this.hovered);
  }

  private cellAt(event: FederatedPointerEvent): GridPoint | null {
    const local = event.getLocalPosition(this.world);
    return this.map.worldToCell(local.x, local.y);
  }

  private readonly onMove = (event: FederatedPointerEvent): void => {
    const cell = this.cellAt(event);
    if (cell?.col === this.hovered?.col && cell?.row === this.hovered?.row) return;
    this.draw(cell);
  };

  private readonly onLeave = (): void => this.draw(null);

  private readonly onTap = (event: FederatedPointerEvent): void => {
    const cell = this.cellAt(event);
    if (cell) this.onCellClick?.(cell);
    this.refresh();
  };

  private draw(cell: GridPoint | null): void {
    this.hovered = cell;
    this.graphics.clear();
    if (!cell) return;
    const size = this.map.cellSize;
    const color = this.map.isBuildable(cell) ? 0x7cff7c : 0xff6b6b;
    this.graphics
      .rect(cell.col * size + 2, cell.row * size + 2, size - 4, size - 4)
      .fill({ color, alpha: 0.18 })
      .stroke({ width: 2, color, alpha: 0.8 });
  }
}
