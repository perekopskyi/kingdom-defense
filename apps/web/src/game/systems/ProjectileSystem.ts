import type { GameSystem } from '../core/GameSystem';
import type { World } from '../core/World';
import { distanceSq } from '../components/Position';
import type { EnemyEntity, ProjectileEntity, TowerEntity } from '../entities/Entity';
import { applyDamage } from './damage';
import { applyPoison } from './StatusEffectSystem';

/** Homing projectiles with an object pool, so firing does not allocate in steady state. */
export class ProjectileSystem implements GameSystem {
  private readonly pool: ProjectileEntity[] = [];

  constructor(private readonly world: World) {
    world.events.on('reset', () => (this.pool.length = 0));
  }

  /** Number of idle projectile objects ready for reuse. */
  get pooled(): number {
    return this.pool.length;
  }

  fire(tower: TowerEntity, target: EnemyEntity): ProjectileEntity {
    const attack = tower.attack;
    const projectile = this.pool.pop() ?? createProjectile();
    projectile.id = this.world.nextId();
    projectile.position.x = tower.position.x;
    projectile.position.y = tower.position.y;
    projectile.destination.x = target.position.x;
    projectile.destination.y = target.position.y;
    projectile.targetId = target.id;
    projectile.damage = attack.damage;
    projectile.damageType = attack.damageType;
    projectile.speed = attack.projectileSpeed;
    projectile.splashRadius = attack.splashRadius;
    projectile.poison = attack.poison;
    projectile.visual = attack.projectile;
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
      if (p.splashRadius > 0) this.explode(p);
      else if (targetAlive) this.hit(p, target);
      this.release(i);
    }
  }

  /** Splash hits every ground enemy in the radius, even if the original target already died. */
  private explode(p: ProjectileEntity): void {
    const radiusSq = p.splashRadius * p.splashRadius;
    for (const enemy of this.world.enemies) {
      if (enemy.flying || enemy.health.current <= 0) continue;
      if (distanceSq(enemy.position, p.position) <= radiusSq) this.hit(p, enemy);
    }
    this.world.events.emit('projectileExploded', {
      x: p.position.x,
      y: p.position.y,
      radius: p.splashRadius,
    });
  }

  private hit(p: ProjectileEntity, enemy: EnemyEntity): void {
    const damage = applyDamage(enemy.health, p.damage, p.damageType);
    if (p.poison && enemy.health.current > 0) applyPoison(enemy, p.poison);
    this.world.events.emit('projectileHit', { projectile: p, enemy, damage });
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
    damageType: 'physical',
    speed: 0,
    splashRadius: 0,
    poison: null,
    visual: 'arrow',
    sourceTowerId: 0,
  };
}
