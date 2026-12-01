import { describe, expect, it } from 'vitest';
import { MAX_BASE_HEALTH, TOTAL_ENEMIES, TOTAL_WAVES } from '../constants/game';
import { MAX_SCORE, calculateScore, maxKillsFor, validateOutcome } from './score';

const victory = {
  result: 'victory',
  wavesCompleted: 10,
  enemiesKilled: 150,
  baseHealth: 12,
} as const;
const defeat = { result: 'defeat', wavesCompleted: 4, enemiesKilled: 40, baseHealth: 0 } as const;

describe('calculateScore', () => {
  it('rewards kills and waves, plus a bonus for victory scaled by base health', () => {
    expect(calculateScore(defeat)).toBe(40 * 10 + 4 * 100);
    expect(calculateScore(victory)).toBe(150 * 10 + 10 * 100 + 1000 + 12 * 50);
  });

  it('caps at a perfect game', () => {
    expect(MAX_SCORE).toBe(TOTAL_ENEMIES * 10 + TOTAL_WAVES * 100 + 1000 + MAX_BASE_HEALTH * 50);
  });
});

describe('validateOutcome', () => {
  it('accepts consistent outcomes', () => {
    expect(validateOutcome(victory)).toBeNull();
    expect(validateOutcome(defeat)).toBeNull();
  });

  it.each([
    [{ ...victory, wavesCompleted: 9 }, 'victory-requires-all-waves'],
    [{ ...victory, baseHealth: 0 }, 'victory-requires-base-health'],
    [{ ...defeat, wavesCompleted: 10 }, 'defeat-requires-unfinished-waves'],
    [{ ...defeat, baseHealth: 3 }, 'defeat-requires-fallen-base'],
    [{ ...defeat, wavesCompleted: 11 }, 'waves-out-of-range'],
    [{ ...defeat, baseHealth: 99 }, 'base-health-out-of-range'],
    [{ ...defeat, enemiesKilled: 1000 }, 'too-many-kills'],
  ] as const)('rejects %o as %s', (outcome, error) => {
    expect(validateOutcome(outcome)).toBe(error);
  });

  it('bounds kills by the enemies that could have spawned', () => {
    expect(maxKillsFor(0)).toBe(8);
    expect(maxKillsFor(1)).toBe(8 + 15);
    expect(maxKillsFor(10)).toBe(TOTAL_ENEMIES);
    expect(validateOutcome({ ...defeat, wavesCompleted: 0, enemiesKilled: 9 })).toBe(
      'too-many-kills',
    );
  });
});
