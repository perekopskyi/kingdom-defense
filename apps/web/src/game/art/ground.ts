import type { GridPoint } from '@kd/shared';
import { TRANSPARENT } from './pixelArt';
import { DECOR, EDGE, GRASS_VARIANTS, PATH_VARIANTS, grassTile, pathTile } from './sprites/map';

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

/** Share of grass cells that get a prop, and of those that get a tree instead. */
const DECOR_CHANCE = 0.28;
const TREE_CHANCE = 0.06;
/** Largest nudge of a small prop inside its cell, in art pixels. */
const DECOR_JITTER = 3;

export type DecorKind = keyof typeof DECOR;
const DECOR_KINDS = Object.keys(DECOR) as DecorKind[];

export type Prop =
  | { readonly kind: 'tree'; readonly cell: GridPoint }
  | {
      readonly kind: DecorKind;
      readonly cell: GridPoint;
      /** Offset inside the cell in art pixels; the art never leaves its cell. */
      readonly dx: number;
      readonly dy: number;
      readonly mirrored: boolean;
    };

/** First and last columns and rows of a prop that hold any pixel. */
function bounds(rows: readonly string[]) {
  const cols = rows.flatMap((row) => [...row].flatMap((c, x) => (c === TRANSPARENT ? [] : [x])));
  const filled = rows.flatMap((row, y) => ([...row].some((c) => c !== TRANSPARENT) ? [y] : []));
  return {
    left: Math.min(...cols),
    right: Math.max(...cols),
    top: Math.min(...filled),
    bottom: Math.max(...filled),
  };
}

const DECOR_BOUNDS = Object.fromEntries(DECOR_KINDS.map((kind) => [kind, bounds(DECOR[kind])]));

/** A random whole number in [min, max], limited to ±DECOR_JITTER. */
function nudge(random: () => number, min: number, max: number): number {
  const lo = Math.max(-DECOR_JITTER, min);
  const hi = Math.min(DECOR_JITTER, max);
  return lo + Math.floor(random() * (hi - lo + 1));
}

/**
 * Where props go: only on grass, a few per map. A tree's crown rises into the cell above,
 * so a tree only stands where that cell is grass on the map. Call with the same `random`
 * right after `groundRows` to keep a map's look stable.
 */
export function decorLayout(layout: GroundLayout, random: () => number): Prop[] {
  const props: Prop[] = [];
  for (let row = 0; row < layout.rows; row++) {
    for (let col = 0; col < layout.cols; col++) {
      const cell = { col, row };
      if (layout.isPath(cell)) continue;
      const roll = random();
      if (roll >= DECOR_CHANCE) continue;
      const above = { col, row: row - 1 };
      if (roll < TREE_CHANCE && layout.isInBounds(above) && !layout.isPath(above)) {
        props.push({ kind: 'tree', cell });
        continue;
      }
      const kind = DECOR_KINDS[Math.floor(random() * DECOR_KINDS.length)]!;
      const box = DECOR_BOUNDS[kind]!;
      const mirrored = random() < 0.5;
      // Mirroring flips which side has room.
      const left = mirrored ? 15 - box.right : box.left;
      const right = mirrored ? 15 - box.left : box.right;
      props.push({
        kind,
        cell,
        dx: nudge(random, -left, 15 - right),
        dy: nudge(random, -box.top, 15 - box.bottom),
        mirrored,
      });
    }
  }
  return props;
}
