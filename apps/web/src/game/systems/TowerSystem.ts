import type { GridPoint } from '@kd/shared';
import type { World } from '../core/World';
import type { TowerConfig, TowerType } from '../config/towers';
import type { TowerEntity } from '../entities/Entity';
import type { MapSystem } from './MapSystem';

export type PlacementResult =
  { ok: true; tower: TowerEntity } | { ok: false; reason: 'out-of-bounds' | 'path' | 'occupied' };

/** Creates and places towers. Costs are checked by the EconomySystem (Phase 3). */
export class TowerSystem {
  constructor(
    private readonly world: World,
    private readonly map: MapSystem,
    private readonly configs: Readonly<Record<TowerType, TowerConfig>>,
  ) {}

  canPlace(cell: GridPoint): PlacementResult | { ok: true } {
    if (!this.map.isInBounds(cell)) return { ok: false, reason: 'out-of-bounds' };
    if (this.map.isPathCell(cell)) return { ok: false, reason: 'path' };
    if (this.map.isOccupied(cell)) return { ok: false, reason: 'occupied' };
    return { ok: true };
  }

  place(type: TowerType, cell: GridPoint): PlacementResult {
    const check = this.canPlace(cell);
    if (!check.ok) return check;

    const config = this.configs[type];
    const stats = config.levels[0];
    const cellSize = this.map.cellSize;
    const tower: TowerEntity = {
      id: this.world.nextId(),
      kind: 'tower',
      type,
      cell: { col: cell.col, row: cell.row },
      position: this.map.cellCenter(cell),
      level: 1,
      attack: {
        damage: stats.damage,
        range: stats.range * cellSize,
        attacksPerSecond: stats.attacksPerSecond,
        cooldown: 0,
        projectileSpeed: stats.projectileSpeed * cellSize,
        canTargetFlying: config.canTargetFlying,
      },
      targetId: null,
    };
    this.map.occupy(cell, tower.id);
    this.world.addTower(tower);
    this.world.events.emit('towerPlaced', { tower });
    return { ok: true, tower };
  }
}
