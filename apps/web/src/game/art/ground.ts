import type { GridPoint } from '@kd/shared';
import { EDGE, GRASS_VARIANTS, PATH_VARIANTS, grassTile, pathTile } from './sprites/map';

export interface GroundLayout {
  readonly cols: number;
  readonly rows: number;
  readonly isPath: (cell: GridPoint) => boolean;
  readonly isInBounds: (cell: GridPoint) => boolean;
}

/** Grass edges a path cell needs: one bit per neighbour that is in the map but not path. */
export function edgeMask(cell: GridPoint, layout: GroundLayout): number {
  const grass = (col: number, row: number) => {
    const neighbour = { col, row };
    return layout.isInBounds(neighbour) && !layout.isPath(neighbour);
  };
  const { col, row } = cell;
  return (
    (grass(col, row - 1) ? EDGE.top : 0) |
    (grass(col + 1, row) ? EDGE.right : 0) |
    (grass(col, row + 1) ? EDGE.bottom : 0) |
    (grass(col - 1, row) ? EDGE.left : 0)
  );
}

/**
 * The whole ground (grass and path, without props) as one image of palette rows,
 * 16 art pixels per cell. One image instead of a sprite per cell leaves no seams
 * between tiles at fractional zoom levels. `random` picks the tile variants.
 */
export function groundRows(layout: GroundLayout, random: () => number): string[] {
  const out: string[] = [];
  for (let row = 0; row < layout.rows; row++) {
    const tiles: string[][] = [];
    for (let col = 0; col < layout.cols; col++) {
      const cell = { col, row };
      const variant = Math.floor(random() * 6);
      tiles.push(
        layout.isPath(cell)
          ? pathTile(edgeMask(cell, layout), variant % PATH_VARIANTS)
          : grassTile(variant % GRASS_VARIANTS),
      );
    }
    for (let y = 0; y < tiles[0]!.length; y++) out.push(tiles.map((tile) => tile[y]).join(''));
  }
  return out;
}
