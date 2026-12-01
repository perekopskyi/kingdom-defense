import { describe, expect, it } from 'vitest';
import { applyDamage, calculateDamage } from './damage';

describe('calculateDamage', () => {
  it('deals full damage without armor', () => {
    expect(calculateDamage(30, 0)).toBe(30);
  });

  it('halves physical damage at 100 armor and never reaches zero', () => {
    expect(calculateDamage(30, 100)).toBe(15);
    expect(calculateDamage(30, 10_000)).toBeGreaterThan(0);
  });

  it('lets magic ignore armor', () => {
    expect(calculateDamage(30, 100, 'magic')).toBe(30);
  });

  it('treats negative armor as zero and non-positive damage as none', () => {
    expect(calculateDamage(30, -50)).toBe(30);
    expect(calculateDamage(0, 0)).toBe(0);
  });
});

describe('applyDamage', () => {
  it('reduces health and returns damage dealt', () => {
    const health = { current: 50, max: 50, armor: 0 };
    expect(applyDamage(health, 20)).toBe(20);
    expect(health.current).toBe(30);
  });

  it('does not overkill below zero', () => {
    const health = { current: 5, max: 50, armor: 0 };
    expect(applyDamage(health, 20)).toBe(5);
    expect(health.current).toBe(0);
    expect(applyDamage(health, 20)).toBe(0);
  });
});
