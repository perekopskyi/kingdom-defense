import { describe, expect, it, vi } from 'vitest';
import type { WaveConfig } from '../config/waves';
import { buildSchedule } from './WaveSystem';
import { createTestGameplay, simulate } from '../testing/fixtures';

describe('buildSchedule', () => {
  it('interleaves groups by time using delays and intervals', () => {
    const wave: WaveConfig = {
      healthMultiplier: 1,
      bonusGold: 0,
      groups: [
        { enemy: 'basic', count: 3, interval: 1 },
        { enemy: 'fast', count: 2, interval: 1, delay: 0.5 },
      ],
    };
    expect(buildSchedule(wave)).toEqual([
      { time: 0, enemy: 'basic' },
      { time: 0.5, enemy: 'fast' },
      { time: 1, enemy: 'basic' },
      { time: 1.5, enemy: 'fast' },
      { time: 2, enemy: 'basic' },
    ]);
  });
});

describe('WaveSystem', () => {
  it('spawns a wave on schedule with its health multiplier', () => {
    const gameplay = createTestGameplay({
      waves: [
        { healthMultiplier: 2, bonusGold: 0, groups: [{ enemy: 'basic', count: 3, interval: 1 }] },
      ],
    });
    const { waves, world } = gameplay;
    waves.startNextWave();
    waves.update(0.01);
    expect(world.enemies).toHaveLength(1);
    expect(world.enemies[0]!.health.max).toBe(120);
    waves.update(1);
    expect(world.enemies).toHaveLength(2);
    expect(waves.phase).toBe('spawning');
    waves.update(1);
    expect(waves.remainingSpawns).toBe(0);
    expect(waves.phase).toBe('clearing');
  });

  it('completes a wave once everything spawned is gone', () => {
    const gameplay = createTestGameplay();
    const { waves, world } = gameplay;
    const onCompleted = vi.fn();
    world.events.on('waveCompleted', onCompleted);
    const onStarted = vi.fn();
    world.events.on('waveStarted', onStarted);

    waves.startNextWave();
    expect(onStarted).toHaveBeenCalledWith({ wave: 1, totalWaves: 2, boss: false });
    waves.update(1);
    expect(waves.phase).toBe('clearing');
    for (const enemy of world.enemies) enemy.health.current = 0;
    simulate(gameplay, 2 / 60); // HealthSystem removes them, then WaveSystem notices

    expect(waves.phase).toBe('cleared');
    expect(onCompleted).toHaveBeenCalledWith({ wave: 1, totalWaves: 2, bonusGold: 10 });
    expect(waves.hasNextWave).toBe(true);
  });

  it('refuses to start a wave while one is running or after the last', () => {
    const { waves, world } = createTestGameplay();
    waves.startNextWave();
    expect(() => waves.startNextWave()).toThrow(/still running/);
    waves.update(5);
    world.reset();
    waves.update(0.01);
    waves.startNextWave();
    waves.update(5);
    world.reset();
    waves.update(0.01);
    expect(waves.isLastWave).toBe(true);
    expect(() => waves.startNextWave()).toThrow(/No waves left/);
  });

  it('flags boss waves when they start', () => {
    const { waves, world } = createTestGameplay({
      waves: [
        { healthMultiplier: 1, bonusGold: 0, groups: [{ enemy: 'boss', count: 1, interval: 1 }] },
      ],
    });
    const onStarted = vi.fn();
    const onBoss = vi.fn();
    world.events.on('waveStarted', onStarted);
    world.events.on('bossSpawned', onBoss);
    waves.startNextWave();
    waves.update(0.01);
    expect(onStarted).toHaveBeenCalledWith(expect.objectContaining({ boss: true }));
    expect(onBoss).toHaveBeenCalledOnce();
  });
});
