import type { GameSystem } from '../core/GameSystem';
import type { World } from '../core/World';
import type { EnemyEntity, ProjectileEntity, TowerEntity } from '../entities/Entity';
import { applyDamage } from './damage';

/** Homing projectiles with an object pool, so firing does not allocate in steady state. */
export class ProjectileSystem implements GameSystem {
  private readonly pool: ProjectileEntity[] = [];

  constructor(private readonly world: World) {}

  /** Number of idle projectile objects ready for reuse. */
  get pooled(): number {
    return this.pool.length;
  }

  fire(tower: TowerEntity, target: EnemyEntity): ProjectileEntity {
    const projectile = this.pool.pop() ?? createProjectile();
    projectile.id = this.world.nextId();
    projectile.position.x = tower.position.x;
    projectile.position.y = tower.position.y;
    projectile.destination.x = target.position.x;
    projectile.destination.y = target.position.y;
    projectile.targetId = target.id;
    projectile.damage = tower.attack.damage;
    projectile.speed = tower.attack.projectileSpeed;
    projectile.sourceTowerId = tower.id;
    this.world.projectiles.push(projectile);
    this.world.events.emit('projectileFired', { projectile });
    return projectile;
  }

  update(dt: number): void {
    const { world } = this;
    for (let i = world.projectiles.length - 1; i >= 0; i--) {
      const p = world.projectiles[i]!;
      const target = world.getEnemy(p.targetId);
      const targetAlive = target !== undefined && target.health.current > 0;
      if (targetAlive) {
        p.destination.x = target.position.x;
        p.destination.y = target.position.y;
      }

      const dx = p.destination.x - p.position.x;
      const dy = p.destination.y - p.position.y;
      const distance = Math.hypot(dx, dy);
      const step = p.speed * dt;

      if (distance > step) {
        p.position.x += (dx / distance) * step;
        p.position.y += (dy / distance) * step;
        continue;
      }

      p.position.x = p.destination.x;
      p.position.y = p.destination.y;
      if (targetAlive) {
        const damage = applyDamage(target.health, p.damage);
        world.events.emit('projectileHit', { projectile: p, enemy: target, damage });
      }
      this.release(i);
    }
  }

  private release(index: number): void {
    const projectiles = this.world.projectiles;
    const projectile = projectiles[index]!;
    const last = projectiles.pop()!;
    if (index < projectiles.length) projectiles[index] = last;
    this.pool.push(projectile);
  }
}

function createProjectile(): ProjectileEntity {
  return {
    id: 0,
    kind: 'projectile',
    position: { x: 0, y: 0 },
    destination: { x: 0, y: 0 },
    targetId: 0,
    damage: 0,
    speed: 0,
    sourceTowerId: 0,
  };
}
