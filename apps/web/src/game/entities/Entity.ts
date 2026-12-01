import type { GridPoint } from '@kd/shared';
import type { Position } from '../components/Position';
import type { Health } from '../components/Health';
import type { Movement } from '../components/Movement';
import type { Attack } from '../components/Attack';
import type { PoisonEffect } from '../components/StatusEffects';
import type { EnemyType } from '../config/enemies';
import type { DamageType, PoisonStats, ProjectileVisual, TowerType } from '../config/towers';

export type EntityId = number;

interface EntityBase {
  readonly id: EntityId;
}

export interface EnemyEntity extends EntityBase {
  readonly kind: 'enemy';
  readonly type: EnemyType;
  readonly position: Position;
  readonly health: Health;
  readonly movement: Movement;
  readonly reward: number;
  readonly baseDamage: number;
  readonly flying: boolean;
  readonly boss: boolean;
  readonly poison: PoisonEffect;
}

export interface TowerEntity extends EntityBase {
  readonly kind: 'tower';
  readonly type: TowerType;
  readonly cell: GridPoint;
  readonly position: Position;
  level: number;
  readonly attack: Attack;
  targetId: EntityId | null;
  /** Gold spent on building and upgrades; selling refunds a share of it. */
  totalSpent: number;
}

/** Projectiles are pooled: the object is reused and gets a new id on each shot. */
export interface ProjectileEntity {
  id: EntityId;
  readonly kind: 'projectile';
  readonly position: Position;
  /** Last known target position; the projectile keeps flying there if the target dies. */
  readonly destination: Position;
  targetId: EntityId;
  damage: number;
  damageType: DamageType;
  /** Pixels per second. */
  speed: number;
  /** Pixels; 0 means single target. */
  splashRadius: number;
  poison: PoisonStats | null;
  visual: ProjectileVisual;
  sourceTowerId: EntityId;
}
