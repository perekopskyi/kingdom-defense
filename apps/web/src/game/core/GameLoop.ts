/** Abstraction over requestAnimationFrame so the loop can be driven manually in tests. */
export interface FrameScheduler {
  request(callback: (timeMs: number) => void): number;
  cancel(handle: number): void;
}

export interface GameLoopOptions {
  scheduler: FrameScheduler;
  /** Advances the simulation by exactly one fixed step (seconds). */
  update: (dtSeconds: number) => void;
  /** Draws the current state. `alpha` in [0, 1) is the progress towards the next step. */
  render: (alpha: number) => void;
  /** Fixed simulation step in milliseconds. Defaults to 60 Hz. */
  stepMs?: number;
  /** Frame time is clamped to this value to avoid a spiral of death after a stall. */
  maxFrameMs?: number;
}

/**
 * Fixed-timestep game loop with an accumulator.
 * Simulation speed is independent of the display frame rate; rendering runs once per frame.
 */
export class GameLoop {
  private readonly scheduler: FrameScheduler;
  private readonly update: (dtSeconds: number) => void;
  private readonly render: (alpha: number) => void;
  readonly stepMs: number;
  private readonly maxFrameMs: number;

  private handle: number | null = null;
  private lastTimeMs: number | null = null;
  private accumulatorMs = 0;
  private paused = false;
  private stepCount = 0;
  private scale = 1;

  constructor(options: GameLoopOptions) {
    this.scheduler = options.scheduler;
    this.update = options.update;
    this.render = options.render;
    this.stepMs = options.stepMs ?? 1000 / 60;
    this.maxFrameMs = options.maxFrameMs ?? 250;
  }

  get isRunning(): boolean {
    return this.handle !== null;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  /** Total number of simulation steps executed. */
  get steps(): number {
    return this.stepCount;
  }

  start(): void {
    if (this.isRunning) return;
    this.lastTimeMs = null;
    this.accumulatorMs = 0;
    this.handle = this.scheduler.request(this.onFrame);
  }

  stop(): void {
    if (this.handle !== null) this.scheduler.cancel(this.handle);
    this.handle = null;
  }

  /** Simulation speed multiplier: 2 runs twice as many fixed steps per real second. */
  get timeScale(): number {
    return this.scale;
  }

  set timeScale(value: number) {
    if (!Number.isFinite(value) || value <= 0) throw new RangeError('timeScale must be positive');
    this.scale = value;
  }

  /** While paused the simulation does not advance, but rendering continues. */
  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    // Drop leftover time so resuming does not run a burst of catch-up steps.
    this.accumulatorMs = 0;
  }

  /** Processes one frame at the given timestamp. Public for deterministic tests. */
  advance(nowMs: number): void {
    if (this.lastTimeMs === null) {
      this.lastTimeMs = nowMs;
      this.render(0);
      return;
    }

    const frameMs = Math.min(Math.max(nowMs - this.lastTimeMs, 0), this.maxFrameMs);
    this.lastTimeMs = nowMs;

    if (!this.paused) {
      this.accumulatorMs += frameMs * this.scale;
      while (this.accumulatorMs >= this.stepMs) {
        this.update(this.stepMs / 1000);
        this.accumulatorMs -= this.stepMs;
        this.stepCount += 1;
      }
    }

    this.render(this.paused ? 0 : this.accumulatorMs / this.stepMs);
  }

  private readonly onFrame = (timeMs: number): void => {
    if (!this.isRunning) return;
    this.handle = this.scheduler.request(this.onFrame);
    this.advance(timeMs);
  };
}

export const browserFrameScheduler: FrameScheduler = {
  request: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};
