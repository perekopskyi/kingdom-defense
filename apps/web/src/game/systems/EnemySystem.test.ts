import { describe, expect, it, vi } from 'vitest';
import { ENEMIES } from '../config/enemies';
import { createTestGameplay } from '../testing/fixtures';

describe('EnemySystem', () => {
  it('spawns an enemy at the path start with config stats', () => {
    const { world, enemies, map } = createTestGameplay();
    const onSpawn = vi.fn();
    world.events.on('enemySpawned', onSpawn);
    const enemy = enemies.spawn('basic');
    expect(enemy.position).toEqual(map.path.start);
    expect(enemy.health.current).toBe(ENEMIES.basic.maxHealth);
    expect(enemy.movement.speed).toBe(ENEMIES.basic.speed * map.cellSize);
    expect(world.enemies).toContain(enemy);
    expect(onSpawn).toHaveBeenCalledWith({ enemy });
  });

  it('moves enemies along the path by speed × dt', () => {
    const { enemies, map } = createTestGameplay();
    const enemy = enemies.spawn('basic');
    enemies.update(2);
    const expected = enemy.movement.speed * 2;
    expect(enemy.movement.distance).toBeCloseTo(expected);
    expect(enemy.position.x).toBeCloseTo(map.path.start.x + expected);
    expect(enemy.position.y).toBe(map.path.start.y);
  });

  it('removes an enemy at the base and damages the base', () => {
    const { world, enemies } = createTestGameplay();
    const onReached = vi.fn();
    world.events.on('enemyReachedBase', onReached);
    const enemy = enemies.spawn('basic');
    enemies.update(1000);
    expect(world.enemies).toHaveLength(0);
    expect(world.baseHealth).toBe(world.maxBaseHealth - enemy.baseDamage);
    expect(onReached).toHaveBeenCalledWith({ enemy, baseHealth: world.baseHealth });
  });

  it('does not move dead enemies', () => {
    const { enemies } = createTestGameplay();
    const enemy = enemies.spawn('basic');
    enemy.health.current = 0;
    enemies.update(1);
    expect(enemy.movement.distance).toBe(0);
  });
});
