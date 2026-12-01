import type { FrameScheduler } from '../core/GameLoop';

/** Deterministic FrameScheduler: frames run only when `tick` is called. */
export class ManualScheduler implements FrameScheduler {
  private nextHandle = 1;
  private readonly pending = new Map<number, (timeMs: number) => void>();
  now = 0;

  request(callback: (timeMs: number) => void): number {
    const handle = this.nextHandle++;
    this.pending.set(handle, callback);
    return handle;
  }

  cancel(handle: number): void {
    this.pending.delete(handle);
  }

  get pendingCount(): number {
    return this.pending.size;
  }

  /** Advances time by `ms` and runs the frame callbacks queued before the tick. */
  tick(ms: number): void {
    this.now += ms;
    const callbacks = [...this.pending.values()];
    this.pending.clear();
    for (const callback of callbacks) callback(this.now);
  }
}
