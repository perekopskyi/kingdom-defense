import type { GameSystem } from '../core/GameSystem';
import type { World } from '../core/World';
import { distanceSq } from '../components/Position';
import type { EnemyEntity, TowerEntity } from '../entities/Entity';
import type { ProjectileSystem } from './ProjectileSystem';

export function canAttack(tower: TowerEntity, enemy: EnemyEntity): boolean {
  if (enemy.health.current <= 0) return false;
  if (enemy.flying && !tower.attack.canTargetFlying) return false;
  const range = tower.attack.range;
  return distanceSq(tower.position, enemy.position) <= range * range;
}

/**
 * "First" targeting: the enemy in range that has travelled furthest along the path.
 * Linear scan is fine for hundreds of enemies; swap for a spatial grid if profiling says so.
 */
export function selectTarget(
  tower: TowerEntity,
  enemies: readonly EnemyEntity[],
): EnemyEntity | null {
  let best: EnemyEntity | null = null;
  for (const enemy of enemies) {
    if (!canAttack(tower, enemy)) continue;
    if (!best || enemy.movement.distance > best.movement.distance) best = enemy;
  }
  return best;
}

/** Target selection and attack timing. Damage is dealt when projectiles land. */
export class CombatSystem implements GameSystem {
  constructor(
    private readonly world: World,
    private readonly projectiles: ProjectileSystem,
  ) {}

  update(dt: number): void {
    const { world } = this;
    for (const tower of world.towers) {
      const attack = tower.attack;
      attack.cooldown -= dt;

      let target = tower.targetId === null ? undefined : world.getEnemy(tower.targetId);
      if (!target || !canAttack(tower, target)) {
        target = selectTarget(tower, world.enemies) ?? undefined;
        tower.targetId = target?.id ?? null;
      }

      if (!target) {
        // Idle towers are ready to fire immediately, but do not bank extra shots.
        attack.cooldown = Math.max(attack.cooldown, 0);
        continue;
      }
      if (attack.cooldown <= 0) {
        this.projectiles.fire(tower, target);
        attack.cooldown += 1 / attack.attacksPerSecond;
      }
    }
  }
}
