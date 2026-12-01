import { describe, expect, it } from 'vitest';
import { World } from '../core/World';
import { StatusEffectSystem, applyPoison } from './StatusEffectSystem';
import { makeEnemy } from '../testing/fixtures';

describe('poison', () => {
  it('deals damage per second for its duration, ignoring armor', () => {
    const world = new World();
    const enemy = makeEnemy({ health: { current: 100, max: 100, armor: 100 } });
    world.addEnemy(enemy);
    applyPoison(enemy, { damagePerSecond: 10, duration: 2 });
    const system = new StatusEffectSystem(world);

    for (let i = 0; i < 180; i++) system.update(1 / 60); // 3 s, longer than the effect

    expect(enemy.health.current).toBeCloseTo(80);
    expect(enemy.poison.remaining).toBe(0);
  });

  it('refreshes duration and keeps the stronger dose instead of stacking', () => {
    const enemy = makeEnemy();
    applyPoison(enemy, { damagePerSecond: 20, duration: 1 });
    applyPoison(enemy, { damagePerSecond: 10, duration: 3 });
    expect(enemy.poison).toEqual({ damagePerSecond: 20, remaining: 3 });
  });

  it('a fresh poison replaces an expired one', () => {
    const enemy = makeEnemy();
    applyPoison(enemy, { damagePerSecond: 20, duration: 1 });
    enemy.poison.remaining = 0;
    applyPoison(enemy, { damagePerSecond: 5, duration: 2 });
    expect(enemy.poison.damagePerSecond).toBe(5);
  });
});
