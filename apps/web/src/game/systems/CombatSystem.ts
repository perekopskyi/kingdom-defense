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

/**
 * Fills `out` with up to `count` attackable enemies, furthest along the path first.
 * Uses insertion into a small array, so no allocation per call.
 */
export function selectTargets(
  tower: TowerEntity,
  enemies: readonly EnemyEntity[],
  count: number,
  out: EnemyEntity[],
): EnemyEntity[] {
  out.length = 0;
  for (const enemy of enemies) {
    if (!canAttack(tower, enemy)) continue;
    let i = out.length;
    if (i === count && enemy.movement.distance <= out[i - 1]!.movement.distance) continue;
    if (i === count) i -= 1;
    while (i > 0 && out[i - 1]!.movement.distance < enemy.movement.distance) {
      out[i] = out[i - 1]!;
      i -= 1;
    }
    out[i] = enemy;
  }
  return out;
}

/** Target selection and attack timing. Damage is dealt when projectiles land. */
export class CombatSystem implements GameSystem {
  private readonly scratch: EnemyEntity[] = [];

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
      if (attack.cooldown > 0) continue;

      if (attack.targets > 1) {
        for (const enemy of selectTargets(tower, world.enemies, attack.targets, this.scratch)) {
          this.projectiles.fire(tower, enemy);
        }
      } else {
        this.projectiles.fire(tower, target);
      }
      attack.cooldown += 1 / attack.attacksPerSecond;
    }
  }
}
