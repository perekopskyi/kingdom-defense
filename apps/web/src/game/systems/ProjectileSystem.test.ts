import { describe, expect, it, vi } from 'vitest';
import { World } from '../core/World';
import { ProjectileSystem } from './ProjectileSystem';
import { makeEnemy, makeTower } from '../testing/fixtures';

function setup() {
  const world = new World();
  const system = new ProjectileSystem(world);
  const tower = makeTower({ position: { x: 0, y: 0 } });
  const enemy = makeEnemy({ position: { x: 100, y: 0 } });
  world.addTower(tower);
  world.addEnemy(enemy);
  return { world, system, tower, enemy };
}

describe('ProjectileSystem', () => {
  it('moves projectiles toward the target at their speed', () => {
    const { world, system, tower, enemy } = setup();
    const p = system.fire(tower, enemy);
    system.update(0.5);
    expect(p.position.x).toBeCloseTo(50);
    expect(world.projectiles).toHaveLength(1);
  });

  it('follows a moving target', () => {
    const { system, tower, enemy } = setup();
    const p = system.fire(tower, enemy);
    enemy.position.y = 100;
    system.update(0.1);
    expect(p.position.y).toBeGreaterThan(0);
  });

  it('damages the target on impact and returns to the pool', () => {
    const { world, system, tower, enemy } = setup();
    const onHit = vi.fn();
    world.events.on('projectileHit', onHit);
    system.fire(tower, enemy);
    system.update(1);
    expect(enemy.health.current).toBe(enemy.health.max - tower.attack.damage);
    expect(world.projectiles).toHaveLength(0);
    expect(system.pooled).toBe(1);
    expect(onHit).toHaveBeenCalledOnce();
  });

  it('reuses pooled projectile objects with a fresh id', () => {
    const { system, tower, enemy } = setup();
    const first = system.fire(tower, enemy);
    const firstId = first.id;
    system.update(1);
    const second = system.fire(tower, enemy);
    expect(second).toBe(first);
    expect(second.id).not.toBe(firstId);
    expect(second.position).toEqual(tower.position);
  });

  it('flies to the last known position and deals no damage if the target died', () => {
    const { world, system, tower, enemy } = setup();
    const p = system.fire(tower, enemy);
    system.update(0.25);
    enemy.health.current = 0;
    enemy.position.x = 1000;
    system.update(1);
    expect(p.position.x).toBe(100);
    expect(world.projectiles).toHaveLength(0);
  });
});

describe('ProjectileSystem splash and poison', () => {
  it('splash damages every ground enemy in the radius but not flying ones', () => {
    const { world, system, tower, enemy } = setup();
    tower.attack.splashRadius = 30;
    const nearby = makeEnemy({ position: { x: 120, y: 0 } });
    const far = makeEnemy({ position: { x: 200, y: 0 } });
    const flyer = makeEnemy({ position: { x: 100, y: 5 }, flying: true });
    for (const e of [nearby, far, flyer]) world.addEnemy(e);
    const onExploded = vi.fn();
    world.events.on('projectileExploded', onExploded);

    system.fire(tower, enemy);
    system.update(2);

    expect(enemy.health.current).toBe(90);
    expect(nearby.health.current).toBe(90);
    expect(far.health.current).toBe(100);
    expect(flyer.health.current).toBe(100);
    expect(onExploded).toHaveBeenCalledWith({ x: 100, y: 0, radius: 30 });
  });

  it('splash still explodes where the target was if it died mid-flight', () => {
    const { world, system, tower, enemy } = setup();
    tower.attack.splashRadius = 30;
    const neighbour = makeEnemy({ position: { x: 110, y: 0 } });
    world.addEnemy(neighbour);
    system.fire(tower, enemy);
    enemy.health.current = 0;
    system.update(2);
    expect(neighbour.health.current).toBe(90);
  });

  it('applies poison and uses the tower damage type', () => {
    const { system, tower, enemy } = setup();
    enemy.health.armor = 100;
    tower.attack.damageType = 'magic';
    tower.attack.poison = { damagePerSecond: 5, duration: 3 };
    system.fire(tower, enemy);
    system.update(2);
    expect(enemy.health.current).toBe(90);
    expect(enemy.poison).toEqual({ damagePerSecond: 5, remaining: 3 });
  });
});
