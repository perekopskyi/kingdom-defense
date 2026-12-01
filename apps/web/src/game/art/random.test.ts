import { describe, expect, it } from 'vitest';
import { hashString, seededRandom } from './random';

describe('seededRandom', () => {
  it('repeats for the same seed and stays in [0, 1)', () => {
    const a = seededRandom(42);
    const b = seededRandom(42);
    const values = Array.from({ length: 50 }, () => a());
    expect(values).toEqual(Array.from({ length: 50 }, () => b()));
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('differs between seeds', () => {
    expect(seededRandom(1)()).not.toBe(seededRandom(2)());
  });
});

describe('hashString', () => {
  it('is stable and spreads similar strings apart', () => {
    expect(hashString('meadow')).toBe(hashString('meadow'));
    expect(hashString('meadow')).not.toBe(hashString('meadows'));
  });
});
