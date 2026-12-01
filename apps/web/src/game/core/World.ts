import type { EnemyEntity, EntityId, ProjectileEntity, TowerEntity } from '../entities/Entity';
import { EventBus } from './EventBus';

export interface GameEvents {
  [key: string]: unknown;
  enemySpawned: { enemy: EnemyEntity };
  enemyKilled: { enemy: EnemyEntity };
  enemyReachedBase: { enemy: EnemyEntity; baseHealth: number };
  towerPlaced: { tower: TowerEntity };
  projectileFired: { projectile: ProjectileEntity };
  projectileHit: { projectile: ProjectileEntity; enemy: EnemyEntity; damage: number };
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
    const enemy = this.enemies[index];
    if (!enemy) throw new RangeError(`No enemy at index ${index}`);
    const last = this.enemies.pop()!;
    if (index < this.enemies.length) this.enemies[index] = last;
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
}
