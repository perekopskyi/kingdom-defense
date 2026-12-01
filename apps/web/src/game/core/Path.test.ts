import { describe, expect, it } from 'vitest';
import { Path } from './Path';

const path = new Path([
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 50 },
]);

describe('Path', () => {
  it('computes total length', () => {
    expect(path.length).toBe(150);
  });

  it('samples positions and segment index by distance', () => {
    const out = { x: 0, y: 0 };
    expect(path.sample(40, out)).toBe(0);
    expect(out).toEqual({ x: 40, y: 0 });
    expect(path.sample(125, out)).toBe(1);
    expect(out).toEqual({ x: 100, y: 25 });
  });

  it('clamps to the start and end', () => {
    const out = { x: 0, y: 0 };
    path.sample(-10, out);
    expect(out).toEqual({ x: 0, y: 0 });
    expect(path.sample(999, out)).toBe(1);
    expect(out).toEqual({ x: 100, y: 50 });
  });

  it('gives the same result whatever the hint', () => {
    const a = { x: 0, y: 0 };
    const b = { x: 0, y: 0 };
    expect(path.sample(30, a, 1)).toBe(path.sample(30, b, 0));
    expect(a).toEqual(b);
  });

  it('rejects paths with fewer than two points', () => {
    expect(() => new Path([{ x: 0, y: 0 }])).toThrow();
  });
});
