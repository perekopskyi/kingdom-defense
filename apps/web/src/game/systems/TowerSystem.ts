import type { GridPoint } from '@kd/shared';
import type { World } from '../core/World';
import type { TowerConfig, TowerLevelStats, TowerType } from '../config/towers';
import type { Attack } from '../components/Attack';
import type { EntityId, TowerEntity } from '../entities/Entity';
import type { MapSystem } from './MapSystem';
import type { EconomySystem } from './EconomySystem';

export type PlacementError = 'out-of-bounds' | 'path' | 'occupied' | 'insufficient-gold';

export type PlacementResult =
  { ok: true; tower: TowerEntity } | { ok: false; reason: PlacementError };

export type UpgradeResult =
  | { ok: true; tower: TowerEntity }
  | { ok: false; reason: 'not-found' | 'max-level' | 'insufficient-gold' };

export type SellResult = { ok: true; refund: number } | { ok: false; reason: 'not-found' };

/** Read-only summary of a tower for UI panels. */
export interface TowerInfo {
  readonly id: EntityId;
  readonly type: TowerType;
  readonly name: string;
  readonly level: number;
  readonly maxLevel: number;
  readonly damage: number;
  /** Cells. */
  readonly range: number;
  readonly attacksPerSecond: number;
  readonly upgradeCost: number | null;
  readonly sellValue: number;
}

/** Builds, upgrades and sells towers. Every gold change goes through the EconomySystem. */
export class TowerSystem {
  constructor(
    private readonly world: World,
    private readonly map: MapSystem,
    private readonly economy: EconomySystem,
    private readonly configs: Readonly<Record<TowerType, TowerConfig>>,
  ) {}

  buildCost(type: TowerType): number {
    return this.configs[type].levels[0].cost;
  }

  canPlace(type: TowerType, cell: GridPoint): { ok: true } | { ok: false; reason: PlacementError } {
    if (!this.map.isInBounds(cell)) return { ok: false, reason: 'out-of-bounds' };
    if (this.map.isPathCell(cell)) return { ok: false, reason: 'path' };
    if (this.map.isOccupied(cell)) return { ok: false, reason: 'occupied' };
    if (!this.economy.canAfford(this.buildCost(type))) {
      return { ok: false, reason: 'insufficient-gold' };
    }
    return { ok: true };
  }

  place(type: TowerType, cell: GridPoint): PlacementResult {
    const check = this.canPlace(type, cell);
    if (!check.ok) return check;

    const config = this.configs[type];
    const cost = config.levels[0].cost;
    this.economy.spend(cost);
    const tower: TowerEntity = {
      id: this.world.nextId(),
      kind: 'tower',
      type,
      cell: { col: cell.col, row: cell.row },
      position: this.map.cellCenter(cell),
      level: 1,
      attack: createAttack(config, config.levels[0], this.map.cellSize),
      targetId: null,
      totalSpent: cost,
    };
    this.map.occupy(cell, tower.id);
    this.world.addTower(tower);
    this.world.events.emit('towerPlaced', { tower });
    return { ok: true, tower };
  }

  /** Cost of the next level, or null at max level. */
  upgradeCost(tower: TowerEntity): number | null {
    return this.configs[tower.type].levels[tower.level]?.cost ?? null;
  }

  upgrade(id: EntityId): UpgradeResult {
    const tower = this.world.getTower(id);
    if (!tower) return { ok: false, reason: 'not-found' };
    const next = this.configs[tower.type].levels[tower.level];
    if (!next) return { ok: false, reason: 'max-level' };
    if (!this.economy.spend(next.cost)) return { ok: false, reason: 'insufficient-gold' };

    tower.level += 1;
    tower.totalSpent += next.cost;
    applyLevelStats(tower.attack, next, this.map.cellSize);
    this.world.events.emit('towerUpgraded', { tower });
    return { ok: true, tower };
  }

  sell(id: EntityId): SellResult {
    const tower = this.world.removeTower(id);
    if (!tower) return { ok: false, reason: 'not-found' };
    this.map.release(tower.cell);
    const refund = this.economy.refundFor(tower.totalSpent);
    this.economy.earn(refund);
    this.world.events.emit('towerSold', { tower, refund });
    return { ok: true, refund };
  }

  info(id: EntityId): TowerInfo | null {
    const tower = this.world.getTower(id);
    if (!tower) return null;
    const config = this.configs[tower.type];
    return {
      id: tower.id,
      type: tower.type,
      name: config.name,
      level: tower.level,
      maxLevel: config.levels.length,
      damage: tower.attack.damage,
      range: tower.attack.range / this.map.cellSize,
      attacksPerSecond: tower.attack.attacksPerSecond,
      upgradeCost: this.upgradeCost(tower),
      sellValue: this.economy.refundFor(tower.totalSpent),
    };
  }
}

function createAttack(config: TowerConfig, stats: TowerLevelStats, cellSize: number): Attack {
  const attack: Attack = {
    damage: 0,
    damageType: config.damageType,
    range: 0,
    attacksPerSecond: 1,
    cooldown: 0,
    projectileSpeed: 0,
    projectile: config.projectile,
    canTargetFlying: config.canTargetFlying,
    splashRadius: 0,
    targets: 1,
    poison: null,
  };
  applyLevelStats(attack, stats, cellSize);
  return attack;
}

/** Copies level stats into the attack component, converting cells to pixels. */
function applyLevelStats(attack: Attack, stats: TowerLevelStats, cellSize: number): void {
  attack.damage = stats.damage;
  attack.range = stats.range * cellSize;
  attack.attacksPerSecond = stats.attacksPerSecond;
  attack.projectileSpeed = stats.projectileSpeed * cellSize;
  attack.splashRadius = (stats.splashRadius ?? 0) * cellSize;
  attack.targets = stats.targets ?? 1;
  attack.poison = stats.poison ?? null;
}
