import { Graphics, type Container } from 'pixi.js';
import type { MapConfig } from '../config/map';

const COLORS = {
  grassLight: 0x5d9b4a,
  grassDark: 0x548f43,
  gridLine: 0x3f6f33,
  path: 0xc8a96a,
  spawn: 0xb03a2e,
  base: 0x2e6db0,
} as const;

/** Draws the static map once. It is redrawn only when the map changes, never per frame. */
export function drawMap(layer: Container, map: MapConfig): void {
  const { cols, rows, cellSize: size, waypoints } = map;
  const g = new Graphics({ label: 'map' });

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      g.rect(col * size, row * size, size, size).fill(
        (row + col) % 2 === 0 ? COLORS.grassLight : COLORS.grassDark,
      );
    }
  }

  for (let i = 1; i < waypoints.length; i++) {
    const a = waypoints[i - 1]!;
    const b = waypoints[i]!;
    const left = Math.min(a.col, b.col) * size;
    const top = Math.min(a.row, b.row) * size;
    const width = (Math.abs(a.col - b.col) + 1) * size;
    const height = (Math.abs(a.row - b.row) + 1) * size;
    g.rect(left, top, width, height).fill(COLORS.path);
  }

  for (let col = 0; col <= cols; col++) g.moveTo(col * size, 0).lineTo(col * size, rows * size);
  for (let row = 0; row <= rows; row++) g.moveTo(0, row * size).lineTo(cols * size, row * size);
  g.stroke({ width: 1, color: COLORS.gridLine, alpha: 0.35 });

  const spawn = waypoints[0];
  const base = waypoints[waypoints.length - 1];
  const inset = size * 0.15;
  if (spawn) {
    g.rect(
      spawn.col * size + inset,
      spawn.row * size + inset,
      size - 2 * inset,
      size - 2 * inset,
    ).fill(COLORS.spawn);
  }
  if (base) {
    g.rect(
      base.col * size + inset,
      base.row * size + inset,
      size - 2 * inset,
      size - 2 * inset,
    ).fill(COLORS.base);
  }

  layer.addChild(g);
}
