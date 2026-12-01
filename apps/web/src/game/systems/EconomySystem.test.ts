import { describe, expect, it, vi } from 'vitest';
import { World } from '../core/World';
import { ECONOMY } from '../config/economy';
import { EconomySystem } from './EconomySystem';
import { makeEnemy } from '../testing/fixtures';

function setup(startingGold = 100) {
  const world = new World();
  const economy = new EconomySystem(world, { ...ECONOMY, startingGold, sellRefundRatio: 0.7 });
  return { world, economy };
}

describe('EconomySystem', () => {
  it('starts with the configured gold', () => {
    expect(setup(150).economy.gold).toBe(150);
  });

  it('spends only what it can afford', () => {
    const { economy } = setup(100);
    expect(economy.spend(60)).toBe(true);
    expect(economy.spend(60)).toBe(false);
    expect(economy.gold).toBe(40);
  });

  it('pays rewards for kills and wave bonuses', () => {
    const { world, economy } = setup(0);
    world.events.emit('enemyKilled', { enemy: makeEnemy({ reward: 7 }) });
    world.events.emit('waveCompleted', { wave: 1, totalWaves: 10, bonusGold: 20 });
    expect(economy.gold).toBe(27);
  });

  it('emits goldChanged with the delta', () => {
    const { world, economy } = setup(100);
    const listener = vi.fn();
    world.events.on('goldChanged', listener);
    economy.spend(30);
    expect(listener).toHaveBeenCalledWith({ gold: 70, delta: -30 });
  });

  it('refunds a share of the amount spent, rounded down', () => {
    expect(setup().economy.refundFor(95)).toBe(66);
  });

  it('rejects negative amounts and resets to the starting gold', () => {
    const { economy } = setup(100);
    expect(() => economy.spend(-1)).toThrow();
    expect(() => economy.earn(-1)).toThrow();
    economy.spend(50);
    economy.reset();
    expect(economy.gold).toBe(100);
  });
});
