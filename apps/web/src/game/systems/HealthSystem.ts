import type { GameSystem } from '../core/GameSystem';
import type { World } from '../core/World';

/** Removes enemies whose health reached zero. Runs after all damage for the step is applied. */
export class HealthSystem implements GameSystem {
  constructor(private readonly world: World) {}

  update(): void {
    const { world } = this;
    for (let i = world.enemies.length - 1; i >= 0; i--) {
      if (world.enemies[i]!.health.current > 0) continue;
      const enemy = world.removeEnemyAt(i);
      world.events.emit('enemyKilled', { enemy });
    }
  }
}
