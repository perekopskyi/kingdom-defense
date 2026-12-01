import type { GameSystem } from '../core/GameSystem';
import type { Path } from '../core/Path';
import type { World } from '../core/World';
import type { EnemyConfig, EnemyType } from '../config/enemies';
import type { EnemyEntity } from '../entities/Entity';

/** Spawns enemies and moves them along the path; enemies that reach the end hit the base. */
export class EnemySystem implements GameSystem {
  constructor(
    private readonly world: World,
    private readonly path: Path,
    private readonly configs: Readonly<Record<EnemyType, EnemyConfig>>,
    private readonly cellSize: number,
  ) {}

  /** `healthMultiplier` scales max health for wave difficulty. */
  spawn(type: EnemyType, healthMultiplier = 1): EnemyEntity {
    const config = this.configs[type];
    const maxHealth = Math.round(config.maxHealth * healthMultiplier);
    const enemy: EnemyEntity = {
      id: this.world.nextId(),
      kind: 'enemy',
      type,
      position: { x: this.path.start.x, y: this.path.start.y },
      health: { current: maxHealth, max: maxHealth, armor: config.armor },
      movement: { speed: config.speed * this.cellSize, distance: 0, pathIndex: 0 },
      reward: config.reward,
      baseDamage: config.baseDamage,
      flying: config.flying,
      boss: config.boss,
      poison: { damagePerSecond: 0, remaining: 0 },
    };
    this.world.addEnemy(enemy);
    this.world.events.emit('enemySpawned', { enemy });
    if (enemy.boss) this.world.events.emit('bossSpawned', { enemy });
    return enemy;
  }

  update(dt: number): void {
    const { world, path } = this;
    for (let i = world.enemies.length - 1; i >= 0; i--) {
      const enemy = world.enemies[i]!;
      if (enemy.health.current <= 0) continue;
      const movement = enemy.movement;
      movement.distance += movement.speed * dt;
      movement.pathIndex = path.sample(movement.distance, enemy.position, movement.pathIndex);

      if (movement.distance >= path.length) {
        world.removeEnemyAt(i);
        world.baseHealth = Math.max(0, world.baseHealth - enemy.baseDamage);
        world.events.emit('enemyReachedBase', { enemy, baseHealth: world.baseHealth });
      }
    }
  }
}
