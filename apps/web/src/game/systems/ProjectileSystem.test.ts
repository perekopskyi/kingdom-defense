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
