import { describe, expect, it, vi } from 'vitest';
import { GameLoop } from './GameLoop';
import { ManualScheduler } from '../testing/ManualScheduler';

function setup(stepMs = 10, maxFrameMs = 250) {
  const scheduler = new ManualScheduler();
  const update = vi.fn();
  const render = vi.fn();
  const loop = new GameLoop({ scheduler, update, render, stepMs, maxFrameMs });
  return { scheduler, update, render, loop };
}

describe('GameLoop', () => {
  it('runs the same number of steps regardless of frame rate', () => {
    const fast = setup();
    fast.loop.start();
    fast.scheduler.tick(0);
    for (let i = 0; i < 100; i++) fast.scheduler.tick(5);

    const slow = setup();
    slow.loop.start();
    slow.scheduler.tick(0);
    for (let i = 0; i < 10; i++) slow.scheduler.tick(50);

    expect(fast.loop.steps).toBe(50);
    expect(slow.loop.steps).toBe(50);
  });

  it('passes the fixed step in seconds to update', () => {
    const { scheduler, update, loop } = setup(20);
    loop.start();
    scheduler.tick(0);
    scheduler.tick(20);
    expect(update).toHaveBeenCalledWith(0.02);
  });

  it('renders once per frame with interpolation alpha', () => {
    const { scheduler, render, loop } = setup(10);
    loop.start();
    scheduler.tick(0);
    scheduler.tick(15);
    expect(render).toHaveBeenCalledTimes(2);
    expect(render).toHaveBeenLastCalledWith(0.5);
  });

  it('clamps long frames to avoid a spiral of death', () => {
    const { scheduler, loop } = setup(10, 100);
    loop.start();
    scheduler.tick(0);
    scheduler.tick(5000);
    expect(loop.steps).toBe(10);
  });

  it('does not update while paused but keeps rendering', () => {
    const { scheduler, update, render, loop } = setup(10);
    loop.start();
    scheduler.tick(0);
    loop.setPaused(true);
    scheduler.tick(100);
    expect(update).not.toHaveBeenCalled();
    expect(render).toHaveBeenCalledTimes(2);

    loop.setPaused(false);
    scheduler.tick(30);
    expect(loop.steps).toBe(3);
  });

  it('stops scheduling frames after stop()', () => {
    const { scheduler, loop } = setup();
    loop.start();
    expect(scheduler.pendingCount).toBe(1);
    loop.stop();
    expect(scheduler.pendingCount).toBe(0);
    expect(loop.isRunning).toBe(false);
  });

  it('runs proportionally more steps at a higher time scale', () => {
    const { scheduler, loop } = setup(10);
    loop.timeScale = 3;
    loop.start();
    scheduler.tick(0);
    scheduler.tick(100);
    expect(loop.steps).toBe(30);
    expect(() => (loop.timeScale = 0)).toThrow(RangeError);
  });
});
