import { describe, expect, it } from 'vitest';
import { AnimationManager } from './AnimationManager';

describe('AnimationManager', () => {
  it('advances tweens only when updated', () => {
    const animations = new AnimationManager();
    const target = { x: 0 };
    animations.to(target, { x: 100, duration: 1, ease: 'none' });

    expect(target.x).toBe(0);
    animations.update(0.5);
    expect(target.x).toBeCloseTo(50);
    animations.update(0.5);
    expect(target.x).toBe(100);
  });

  it('starts new tweens at the current time and removes finished ones', () => {
    const animations = new AnimationManager();
    animations.update(10);
    const target = { x: 0 };
    animations.to(target, { x: 10, duration: 1, ease: 'none' });
    expect(animations.activeCount).toBe(1);
    animations.update(0.5);
    expect(target.x).toBeCloseTo(5);
    animations.update(1);
    expect(animations.activeCount).toBe(0);
  });

  it('kills the tweens of a removed entity without touching others', () => {
    const animations = new AnimationManager();
    const removed = { x: 0 };
    const kept = { x: 0 };
    animations.to(removed, { x: 100, duration: 1, ease: 'none' });
    animations.to(kept, { x: 100, duration: 1, ease: 'none' });

    animations.killTweensOf(removed);
    animations.update(1);

    expect(removed.x).toBe(0);
    expect(kept.x).toBe(100);
  });

  it('runs child timelines in sequence', () => {
    const animations = new AnimationManager();
    const target = { x: 0, y: 0 };
    animations
      .timeline()
      .to(target, { x: 1, duration: 1, ease: 'none' })
      .to(target, { y: 1, duration: 1, ease: 'none' });
    animations.update(1.5);
    expect(target.x).toBe(1);
    expect(target.y).toBeCloseTo(0.5);
  });

  it('stops everything on destroy', () => {
    const animations = new AnimationManager();
    const target = { x: 0 };
    animations.to(target, { x: 100, duration: 1 });
    animations.destroy();
    animations.update(1);
    expect(target.x).toBe(0);
  });
});
