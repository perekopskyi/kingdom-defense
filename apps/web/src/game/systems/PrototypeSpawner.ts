import type { GameSystem } from '../core/GameSystem';
import type { EnemyType } from '../config/enemies';
import type { EnemySystem } from './EnemySystem';

/**
 * Phase 2 stand-in for the WaveSystem: spawns one enemy type at a fixed interval.
 * Replaced by configured waves in Phase 3.
 */
export class PrototypeSpawner implements GameSystem {
  private timer = 0;

  constructor(
    private readonly enemies: EnemySystem,
    private readonly type: EnemyType,
    private readonly intervalSeconds: number,
  ) {}

  update(dt: number): void {
    this.timer -= dt;
    while (this.timer <= 0) {
      this.enemies.spawn(this.type);
      this.timer += this.intervalSeconds;
    }
  }
}
