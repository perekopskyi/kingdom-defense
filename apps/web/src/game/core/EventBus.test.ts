import { describe, expect, it, vi } from 'vitest';
import { EventBus } from './EventBus';

describe('EventBus', () => {
  it('delivers payloads to listeners of that type only', () => {
    const bus = new EventBus<{ a: number; b: string }>();
    const onA = vi.fn();
    const onB = vi.fn();
    bus.on('a', onA);
    bus.on('b', onB);
    bus.emit('a', 1);
    expect(onA).toHaveBeenCalledWith(1);
    expect(onB).not.toHaveBeenCalled();
  });

  it('unsubscribes', () => {
    const bus = new EventBus<{ a: number }>();
    const onA = vi.fn();
    const off = bus.on('a', onA);
    off();
    bus.emit('a', 1);
    expect(onA).not.toHaveBeenCalled();
  });
});
