import { describe, expect, it, vi } from 'vitest';
import { ENEMIES } from '../config/enemies';
import { createTestGameplay, simulate } from '../testing/fixtures';

describe('gameplay integration', () => {
  it('a tower kills an enemy walking past it', () => {
    const gameplay = createTestGameplay();
    const { world, towers, enemies } = gameplay;
    const onKilled = vi.fn();
    world.events.on('enemyKilled', onKilled);
    towers.place('archer', { col: 4, row: 0 });
    towers.place('archer', { col: 5, row: 2 });
    const enemy = enemies.spawn('basic');

    simulate(gameplay, 10);

    expect(onKilled).toHaveBeenCalledWith({ enemy });
    expect(world.enemies).toHaveLength(0);
    expect(world.baseHealth).toBe(world.maxBaseHealth);
  });

  it('an undefended enemy reaches the base', () => {
    const gameplay = createTestGameplay();
    const enemy = gameplay.enemies.spawn('basic');
    const secondsToBase = gameplay.map.path.length / enemy.movement.speed;

    simulate(gameplay, secondsToBase + 0.1);

    expect(gameplay.world.enemies).toHaveLength(0);
    expect(gameplay.world.baseHealth).toBe(gameplay.world.maxBaseHealth - ENEMIES.basic.baseDamage);
  });

  it('projectile objects are recycled across many shots', () => {
    const gameplay = createTestGameplay();
    gameplay.towers.place('archer', { col: 4, row: 0 });
    for (let i = 0; i < 5; i++) gameplay.enemies.spawn('basic');

    simulate(gameplay, 20);

    const created = gameplay.projectiles.pooled + gameplay.world.projectiles.length;
    expect(created).toBeLessThan(5);
  });
});
