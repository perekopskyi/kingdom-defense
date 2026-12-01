import { describe, expect, it } from 'vitest';
import { World } from '../core/World';
import { CombatSystem, canAttack, selectTarget, selectTargets } from './CombatSystem';
import { ProjectileSystem } from './ProjectileSystem';
import { makeEnemy, makeTower } from '../testing/fixtures';

describe('selectTarget', () => {
  const tower = makeTower({ position: { x: 0, y: 0 } });

  it('picks the enemy furthest along the path within range', () => {
    const near = makeEnemy({ position: { x: 10, y: 0 } });
    near.movement.distance = 5;
    const ahead = makeEnemy({ position: { x: 40, y: 0 } });
    ahead.movement.distance = 30;
    const outOfRange = makeEnemy({ position: { x: 60, y: 0 } });
    outOfRange.movement.distance = 100;

    expect(selectTarget(tower, [near, ahead, outOfRange])).toBe(ahead);
  });

  it('returns null when nothing is in range', () => {
    expect(selectTarget(tower, [makeEnemy({ position: { x: 51, y: 0 } })])).toBeNull();
  });

  it('includes enemies exactly at the range boundary', () => {
    expect(canAttack(tower, makeEnemy({ position: { x: 30, y: 40 } }))).toBe(true);
  });

  it('skips dead enemies and flying enemies the tower cannot hit', () => {
    const dead = makeEnemy({ position: { x: 1, y: 0 }, health: { current: 0, max: 1, armor: 0 } });
    const flying = makeEnemy({ position: { x: 1, y: 0 }, flying: true });
    expect(selectTarget(tower, [dead, flying])).toBeNull();

    const antiAir = makeTower({ attack: { ...tower.attack, canTargetFlying: true } });
    expect(selectTarget(antiAir, [flying])).toBe(flying);
  });
});

describe('CombatSystem', () => {
  function setup() {
    const world = new World();
    const projectiles = new ProjectileSystem(world);
    const combat = new CombatSystem(world, projectiles);
    const tower = makeTower({ position: { x: 0, y: 0 } });
    world.addTower(tower);
    return { world, combat, tower };
  }

  it('fires at attack speed while a target is in range', () => {
    const { world, combat, tower } = setup();
    const enemy = makeEnemy({ position: { x: 20, y: 0 } });
    world.addEnemy(enemy);

    const dt = 1 / 60;
    for (let i = 0; i < 150; i++) combat.update(dt); // 2.5 s at 1 attack/s: shots at 0, 1, 2 s

    expect(tower.targetId).toBe(enemy.id);
    expect(world.projectiles).toHaveLength(3);
  });

  it('drops a target that leaves range and does not bank shots while idle', () => {
    const { world, combat, tower } = setup();
    const enemy = makeEnemy({ position: { x: 20, y: 0 } });
    world.addEnemy(enemy);
    combat.update(0.1);
    expect(world.projectiles).toHaveLength(1);

    enemy.position.x = 500;
    for (let i = 0; i < 10; i++) combat.update(1);
    expect(tower.targetId).toBeNull();
    expect(tower.attack.cooldown).toBe(0);

    enemy.position.x = 20;
    combat.update(0.1);
    expect(world.projectiles).toHaveLength(2);
  });
});

describe('selectTargets', () => {
  it('returns up to N enemies in range, furthest along first', () => {
    const tower = makeTower({ position: { x: 0, y: 0 } });
    const enemies = [5, 40, 20, 30, 10].map((distance) => {
      const enemy = makeEnemy({ position: { x: 10, y: 0 } });
      enemy.movement.distance = distance;
      return enemy;
    });
    const out = selectTargets(tower, enemies, 3, []);
    expect(out.map((e) => e.movement.distance)).toEqual([40, 30, 20]);
  });

  it('returns fewer when fewer are in range', () => {
    const tower = makeTower({ position: { x: 0, y: 0 } });
    expect(selectTargets(tower, [makeEnemy({ position: { x: 1, y: 0 } })], 3, [])).toHaveLength(1);
  });
});

describe('CombatSystem with multi-target towers', () => {
  it('fires one projectile per target in a single attack', () => {
    const world = new World();
    const combat = new CombatSystem(world, new ProjectileSystem(world));
    const tower = makeTower({ position: { x: 0, y: 0 } });
    tower.attack.targets = 2;
    world.addTower(tower);
    for (let i = 0; i < 3; i++) world.addEnemy(makeEnemy({ position: { x: 10 + i, y: 0 } }));

    combat.update(0.01);

    expect(world.projectiles).toHaveLength(2);
    expect(new Set(world.projectiles.map((p) => p.targetId)).size).toBe(2);
  });
});
