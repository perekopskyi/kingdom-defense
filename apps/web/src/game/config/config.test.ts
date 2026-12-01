import { describe, expect, it } from 'vitest';
import { TOTAL_WAVES } from '@kd/shared';
import { ENEMIES } from './enemies';
import { TOWERS } from './towers';
import { WAVES } from './waves';
import { ECONOMY } from './economy';

describe('game configuration', () => {
  it('defines the four tower types with valid, improving levels', () => {
    expect(Object.keys(TOWERS).sort()).toEqual(['archer', 'cannon', 'mage', 'poison']);
    for (const tower of Object.values(TOWERS)) {
      for (const [i, level] of tower.levels.entries()) {
        expect(level.damage).toBeGreaterThan(0);
        expect(level.range).toBeGreaterThan(0);
        expect(level.attacksPerSecond).toBeGreaterThan(0);
        expect(level.projectileSpeed).toBeGreaterThan(0);
        expect(level.cost).toBeGreaterThan(0);
        if (i > 0) expect(level.damage).toBeGreaterThan(tower.levels[i - 1]!.damage);
      }
    }
  });

  it('gives each tower its specified role', () => {
    expect(TOWERS.cannon.levels.every((l) => (l.splashRadius ?? 0) > 0)).toBe(true);
    expect(TOWERS.mage.levels.every((l) => (l.targets ?? 1) > 1)).toBe(true);
    expect(TOWERS.mage.damageType).toBe('magic');
    expect(TOWERS.poison.levels.every((l) => l.poison !== undefined)).toBe(true);
    expect(TOWERS.archer.levels[0].attacksPerSecond).toBeGreaterThan(
      TOWERS.cannon.levels[0].attacksPerSecond,
    );
  });

  it('defines the five enemy types with their traits', () => {
    expect(Object.keys(ENEMIES).sort()).toEqual(['basic', 'boss', 'fast', 'flying', 'tank']);
    expect(ENEMIES.fast.speed).toBeGreaterThan(ENEMIES.basic.speed);
    expect(ENEMIES.fast.maxHealth).toBeLessThan(ENEMIES.basic.maxHealth);
    expect(ENEMIES.tank.maxHealth).toBeGreaterThan(ENEMIES.basic.maxHealth);
    expect(ENEMIES.tank.speed).toBeLessThan(ENEMIES.basic.speed);
    expect(ENEMIES.flying.flying).toBe(true);
    expect(ENEMIES.boss.boss).toBe(true);
    expect(ENEMIES.boss.reward).toBeGreaterThan(ENEMIES.tank.reward);
  });

  it('has ten waves of growing difficulty, ending with a boss', () => {
    expect(WAVES).toHaveLength(TOTAL_WAVES);
    for (const [i, wave] of WAVES.entries()) {
      expect(wave.groups.length).toBeGreaterThan(0);
      for (const group of wave.groups) {
        expect(ENEMIES[group.enemy]).toBeDefined();
        expect(group.count).toBeGreaterThan(0);
        expect(group.interval).toBeGreaterThan(0);
      }
      if (i > 0)
        expect(wave.healthMultiplier).toBeGreaterThanOrEqual(WAVES[i - 1]!.healthMultiplier);
    }
    expect(WAVES.at(-1)!.groups.some((g) => ENEMIES[g.enemy].boss)).toBe(true);
  });

  it('lets the player afford at least one tower of any type at the start', () => {
    for (const tower of Object.values(TOWERS)) {
      expect(tower.levels[0].cost).toBeLessThanOrEqual(ECONOMY.startingGold);
    }
  });
});

describe('shared constants stay in sync with the game config', () => {
  it('matches enemy counts per wave and base health', async () => {
    const shared = await import('@kd/shared');
    expect(WAVES.map((w) => w.groups.reduce((sum, g) => sum + g.count, 0))).toEqual(
      shared.ENEMIES_PER_WAVE,
    );
    expect(ECONOMY.baseHealth).toBe(shared.MAX_BASE_HEALTH);
  });
});
