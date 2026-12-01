import type { GameSystem } from '../core/GameSystem';
import type { World } from '../core/World';
import type { PoisonStats } from '../config/towers';
import type { EnemyEntity } from '../entities/Entity';
import { applyDamage } from './damage';

export function applyPoison(enemy: EnemyEntity, poison: PoisonStats): void {
  const effect = enemy.poison;
  effect.damagePerSecond = Math.max(
    effect.remaining > 0 ? effect.damagePerSecond : 0,
    poison.damagePerSecond,
  );
  effect.remaining = Math.max(effect.remaining, poison.duration);
}

/** Ticks damage-over-time effects. Poison ignores armor. */
export class StatusEffectSystem implements GameSystem {
  constructor(private readonly world: World) {}

  update(dt: number): void {
    for (const enemy of this.world.enemies) {
      const poison = enemy.poison;
      if (poison.remaining <= 0 || enemy.health.current <= 0) continue;
      const tick = Math.min(dt, poison.remaining);
      applyDamage(enemy.health, poison.damagePerSecond * tick, 'magic');
      poison.remaining -= tick;
      if (poison.remaining <= 1e-9) {
        poison.remaining = 0;
        poison.damagePerSecond = 0;
      }
    }
  }
}
