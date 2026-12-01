import { GameState } from '@kd/shared';
import { GameLoop, type FrameScheduler } from './GameLoop';
import { GameStateMachine, type StateChangeListener } from './GameStateMachine';

/** A unit of simulation logic advanced once per fixed step. */
export interface GameSystem {
  update(dtSeconds: number): void;
}

/** Read-only view of the world. Implemented by the PixiJS layer, or a no-op in tests. */
export interface Renderer {
  render(alpha: number): void;
  destroy(): void;
}

export interface GameEngineDeps {
  scheduler: FrameScheduler;
  renderer: Renderer;
  systems?: readonly GameSystem[];
  stateMachine?: GameStateMachine;
  stepMs?: number;
}

/** Coordinates the loop, the state machine, the systems and the renderer. */
export class GameEngine {
  private readonly loop: GameLoop;
  private readonly renderer: Renderer;
  private readonly systems: readonly GameSystem[];
  readonly stateMachine: GameStateMachine;
  private elapsedSeconds = 0;
  private unsubscribe: (() => void) | null;

  constructor(deps: GameEngineDeps) {
    this.renderer = deps.renderer;
    this.systems = deps.systems ?? [];
    this.stateMachine = deps.stateMachine ?? new GameStateMachine();
    this.loop = new GameLoop({
      scheduler: deps.scheduler,
      update: this.update,
      render: (alpha) => this.renderer.render(alpha),
      ...(deps.stepMs !== undefined && { stepMs: deps.stepMs }),
    });
    this.unsubscribe = this.stateMachine.subscribe((next) => {
      this.loop.setPaused(next === GameState.Paused);
    });
  }

  get state(): GameState {
    return this.stateMachine.state;
  }

  /** Simulated time in seconds; does not advance while paused. */
  get time(): number {
    return this.elapsedSeconds;
  }

  get isRunning(): boolean {
    return this.loop.isRunning;
  }

  /** Starts rendering. Call once after construction. */
  start(): void {
    this.loop.start();
  }

  /** MENU → PREPARING: a new game begins, the player can build. */
  startGame(): void {
    this.elapsedSeconds = 0;
    this.stateMachine.transition(GameState.Preparing);
  }

  /** PREPARING → PLAYING: the next wave starts. */
  startWave(): void {
    this.stateMachine.transition(GameState.Playing);
  }

  pause(): void {
    this.stateMachine.pause();
  }

  resume(): void {
    this.stateMachine.resume();
  }

  togglePause(): void {
    if (this.state === GameState.Paused) this.resume();
    else if (this.stateMachine.canPause) this.pause();
  }

  onStateChange(listener: StateChangeListener): () => void {
    return this.stateMachine.subscribe(listener);
  }

  destroy(): void {
    this.loop.stop();
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.renderer.destroy();
  }

  private readonly update = (dtSeconds: number): void => {
    this.elapsedSeconds += dtSeconds;
    for (const system of this.systems) system.update(dtSeconds);
  };
}
