import { Graphics, Rectangle, type Container, type FederatedPointerEvent } from 'pixi.js';
import type { GridPoint } from '@kd/shared';
import type { MapSystem } from '../systems/MapSystem';

export type CellClickHandler = (cell: GridPoint) => void;

/** What the cursor is about to build, if anything. */
export interface BuildPreview {
  /** Pixels. */
  readonly range: number;
  readonly canPlace: (cell: GridPoint) => boolean;
}

/**
 * Pointer input over the map. In build mode it highlights the hovered cell (green or red)
 * with the tower's range; otherwise it outlines cells that hold a tower.
 * Redraws only when the hovered cell or the preview changes.
 */
export class CellHighlight {
  private readonly graphics = new Graphics({ label: 'cell-highlight' });
  /** Cell grid, shown only while choosing where to build. */
  private readonly grid = new Graphics({ label: 'build-grid', visible: false });
  private hovered: GridPoint | null = null;
  private preview: BuildPreview | null = null;
  onCellClick: CellClickHandler | null = null;

  constructor(
    private readonly map: MapSystem,
    private readonly world: Container,
    inputLayer: Container,
    overlay: Container,
  ) {
    // The grid lies on the ground, under towers and enemies; the hover highlight sits on top.
    inputLayer.addChild(this.grid);
    overlay.addChild(this.graphics);
    this.drawGrid();
    inputLayer.eventMode = 'static';
    inputLayer.cursor = 'pointer';
    inputLayer.hitArea = new Rectangle(0, 0, map.width, map.height);
    inputLayer.on('pointermove', this.onMove);
    inputLayer.on('pointerleave', this.onLeave);
    inputLayer.on('pointertap', this.onTap);
  }

  setPreview(preview: BuildPreview | null): void {
    this.preview = preview;
    this.grid.visible = preview !== null;
    this.refresh();
  }

  /** Re-evaluates the highlight, e.g. after gold or towers changed. */
  refresh(): void {
    this.draw(this.hovered);
  }

  private drawGrid(): void {
    const { cols, rows, cellSize: size } = this.map;
    const g = this.grid;
    for (let col = 1; col < cols; col++) g.moveTo(col * size, 0).lineTo(col * size, rows * size);
    for (let row = 1; row < rows; row++) g.moveTo(0, row * size).lineTo(cols * size, row * size);
    // One device pixel wide at any zoom, so it never blurs or vanishes on small screens.
    g.stroke({ width: 1, pixelLine: true, color: 0x1e140c, alpha: 0.25 });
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
    const g = this.graphics.clear();
    if (!cell) return;
    const size = this.map.cellSize;
    const x = cell.col * size;
    const y = cell.row * size;

    if (this.preview) {
      const ok = this.preview.canPlace(cell);
      const color = ok ? 0x7cff7c : 0xff6b6b;
      g.rect(x + 2, y + 2, size - 4, size - 4)
        .fill({ color, alpha: 0.18 })
        .stroke({ width: 2, color, alpha: 0.8 });
      if (ok) {
        g.circle(x + size / 2, y + size / 2, this.preview.range)
          .fill({ color: 0xffffff, alpha: 0.06 })
          .stroke({ width: 2, color: 0xffffff, alpha: 0.35 });
      }
    } else if (this.map.isOccupied(cell)) {
      g.rect(x + 2, y + 2, size - 4, size - 4).stroke({ width: 2, color: 0xffffff, alpha: 0.6 });
    }
  }
}
