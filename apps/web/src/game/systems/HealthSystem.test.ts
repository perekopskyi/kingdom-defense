import { describe, expect, it, vi } from 'vitest';
import { World } from '../core/World';
import { HealthSystem } from './HealthSystem';
import { makeEnemy } from '../testing/fixtures';

describe('HealthSystem', () => {
  it('removes dead enemies and emits enemyKilled', () => {
    const world = new World();
    const alive = makeEnemy();
    const dead = makeEnemy({ health: { current: 0, max: 10, armor: 0 } });
    world.addEnemy(alive);
    world.addEnemy(dead);
    const onKilled = vi.fn();
    world.events.on('enemyKilled', onKilled);

    new HealthSystem(world).update();

    expect(world.enemies).toEqual([alive]);
    expect(world.getEnemy(dead.id)).toBeUndefined();
    expect(onKilled).toHaveBeenCalledWith({ enemy: dead });
  });
});
