import { describe, expect, it } from 'vitest';
import { World } from './World';
import { makeEnemy } from '../testing/fixtures';

describe('World', () => {
  it('issues unique increasing ids', () => {
    const world = new World();
    const a = world.nextId();
    expect(world.nextId()).toBeGreaterThan(a);
  });

  it('removes enemies by swapping with the last one and keeps the index in sync', () => {
    const world = new World();
    const [a, b, c] = [makeEnemy(), makeEnemy(), makeEnemy()];
    world.addEnemy(a);
    world.addEnemy(b);
    world.addEnemy(c);
    expect(world.removeEnemyAt(0)).toBe(a);
    expect(world.enemies).toEqual([c, b]);
    expect(world.getEnemy(a.id)).toBeUndefined();
    expect(world.getEnemy(c.id)).toBe(c);
  });
});
