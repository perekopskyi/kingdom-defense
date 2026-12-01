import { describe, expect, it } from 'vitest';
import { ParticleSystem, type ParticleView } from './ParticleSystem';
import { Pool } from './Pool';

type TestView = ParticleView & { scaleValue: number };

function createView(): TestView {
  const v: TestView = {
    x: 0,
    y: 0,
    alpha: 0,
    rotation: 0,
    tint: 0,
    visible: false,
    scaleValue: 1,
    scale: { set: (value: number) => (v.scaleValue = value) },
  };
  return v;
}

const BURST = {
  count: 5,
  speed: [100, 100],
  life: [1, 1],
  tint: 0xff0000,
  scale: [1, 0],
  angle: 0,
  spread: 0,
} as const;

describe('Pool', () => {
  it('reuses released objects and respects capacity', () => {
    let made = 0;
    const pool = new Pool(() => ({ n: made++ }), 2);
    const a = pool.acquire();
    const b = pool.acquire();
    expect(pool.acquire()).toBeNull();
    pool.release(a!);
    expect(pool.acquire()).toBe(a);
    expect(b).not.toBe(a);
    expect(pool.size).toBe(2);
  });
});

describe('ParticleSystem', () => {
  it('emits visible particles at the origin', () => {
    const particles = new ParticleSystem(createView, 10, () => 0.5);
    expect(particles.burst(10, 20, BURST)).toBe(5);
    expect(particles.activeCount).toBe(5);
  });

  it('moves particles by velocity and gravity and shrinks them over life', () => {
    const views: TestView[] = [];
    const particles = new ParticleSystem(
      () => {
        const v = createView();
        views.push(v);
        return v;
      },
      10,
      () => 0.5,
    );
    particles.burst(0, 0, { ...BURST, count: 1, gravity: 10 });
    particles.update(0.5);
    const v = views[0]!;
    expect(v.x).toBeCloseTo(50);
    expect(v.y).toBeCloseTo(2.5);
    expect(v.scaleValue).toBeCloseTo(0.5);
  });

  it('recycles particles when they expire and hides them', () => {
    const views: ParticleView[] = [];
    const particles = new ParticleSystem(
      () => {
        const v = createView();
        views.push(v);
        return v;
      },
      5,
      () => 0.5,
    );
    particles.burst(0, 0, BURST);
    particles.update(1.1);
    expect(particles.activeCount).toBe(0);
    expect(views.every((v) => !v.visible)).toBe(true);

    particles.burst(0, 0, BURST);
    expect(views).toHaveLength(5);
  });

  it('emits fewer particles than requested when the pool is full', () => {
    const particles = new ParticleSystem(createView, 3, () => 0.5);
    expect(particles.burst(0, 0, BURST)).toBe(3);
    expect(particles.burst(0, 0, BURST)).toBe(0);
  });

  it('clears all particles', () => {
    const particles = new ParticleSystem(createView, 10, () => 0.5);
    particles.burst(0, 0, BURST);
    particles.clear();
    expect(particles.activeCount).toBe(0);
  });
});
