import type { EnemyEntity, EntityId, ProjectileEntity, TowerEntity } from '../entities/Entity';
import { EventBus } from './EventBus';

export interface GameEvents {
  [key: string]: unknown;
  enemySpawned: { enemy: EnemyEntity };
  bossSpawned: { enemy: EnemyEntity };
  enemyKilled: { enemy: EnemyEntity };
  enemyReachedBase: { enemy: EnemyEntity; baseHealth: number };
  towerPlaced: { tower: TowerEntity };
  towerUpgraded: { tower: TowerEntity };
  towerSold: { tower: TowerEntity; refund: number };
  projectileFired: { projectile: ProjectileEntity };
  projectileHit: { projectile: ProjectileEntity; enemy: EnemyEntity; damage: number };
  /** Splash projectiles report where they exploded. */
  projectileExploded: { x: number; y: number; radius: number };
  goldChanged: { gold: number; delta: number };
  waveStarted: { wave: number; totalWaves: number; boss: boolean };
  waveCompleted: { wave: number; totalWaves: number; bonusGold: number };
  /** World was cleared for a new game. */
  reset: Record<string, never>;
}

export const DEFAULT_BASE_HEALTH = 20;

/**
 * Holds all simulation entities, grouped by kind.
 * Entity counts stay in the hundreds, so plain arrays plus an id index are enough;
 * a full archetype ECS would add complexity without a measurable gain.
 */
export class World {
  readonly enemies: EnemyEntity[] = [];
  readonly towers: TowerEntity[] = [];
  readonly projectiles: ProjectileEntity[] = [];
  readonly events = new EventBus<GameEvents>();
  baseHealth: number;

  private readonly enemyIndex = new Map<EntityId, EnemyEntity>();
  private readonly towerIndex = new Map<EntityId, TowerEntity>();
  /** Never reset, so ids stay unique across games and stale views cannot match. */
  private lastId = 0;

  constructor(readonly maxBaseHealth = DEFAULT_BASE_HEALTH) {
    this.baseHealth = maxBaseHealth;
  }

  nextId(): EntityId {
    this.lastId += 1;
    return this.lastId;
  }

  addEnemy(enemy: EnemyEntity): void {
    this.enemies.push(enemy);
    this.enemyIndex.set(enemy.id, enemy);
  }

  getEnemy(id: EntityId): EnemyEntity | undefined {
    return this.enemyIndex.get(id);
  }

  /** O(1) removal; order of `enemies` is not meaningful. */
  removeEnemyAt(index: number): EnemyEntity {
    const enemy = swapRemove(this.enemies, index);
    this.enemyIndex.delete(enemy.id);
    return enemy;
  }

  addTower(tower: TowerEntity): void {
    this.towers.push(tower);
    this.towerIndex.set(tower.id, tower);
  }

  getTower(id: EntityId): TowerEntity | undefined {
    return this.towerIndex.get(id);
  }

  removeTower(id: EntityId): TowerEntity | undefined {
    const index = this.towers.findIndex((tower) => tower.id === id);
    if (index === -1) return undefined;
    const tower = swapRemove(this.towers, index);
    this.towerIndex.delete(id);
    return tower;
  }

  /** Clears all entities and restores the base; listeners stay subscribed. */
  reset(): void {
    this.enemies.length = 0;
    this.towers.length = 0;
    this.projectiles.length = 0;
    this.enemyIndex.clear();
    this.towerIndex.clear();
    this.baseHealth = this.maxBaseHealth;
    this.events.emit('reset', {});
  }
}

function swapRemove<T>(items: T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new RangeError(`No item at index ${index}`);
  const last = items.pop()!;
  if (index < items.length) items[index] = last;
  return item;
}
