import type { GridPoint } from '@kd/shared';
import type { GameEngine } from '../game/core/GameEngine';
import type { PixiRenderer } from '../game/rendering/PixiRenderer';

/** Read-only probes for end-to-end tests. Installed only in development builds. */
export interface DevHooks {
  state: () => string;
  gold: () => number;
  baseHealth: () => number;
  towers: () => { id: number; type: string; level: number; col: number; row: number }[];
  enemies: () => number;
  /** Viewport coordinates of a cell centre, for real pointer clicks on the canvas. */
  cellToClient: (cell: GridPoint) => { x: number; y: number };
}

declare global {
  interface Window {
    __KD__?: DevHooks;
  }
}

export function installDevHooks(engine: GameEngine, renderer: PixiRenderer): () => void {
  if (!import.meta.env.DEV) return () => {};
  const { world, economy, map } = engine.gameplay;
  window.__KD__ = {
    state: () => engine.state,
    gold: () => economy.gold,
    baseHealth: () => world.baseHealth,
    towers: () => world.towers.map((t) => ({ id: t.id, type: t.type, level: t.level, ...t.cell })),
    enemies: () => world.enemies.length,
    cellToClient: (cell) => {
      const center = map.cellCenter(cell);
      return renderer.worldToClient(center.x, center.y);
    },
  };
  return () => {
    delete window.__KD__;
  };
}
