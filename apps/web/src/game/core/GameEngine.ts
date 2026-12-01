import { GameState, type GridPoint } from '@kd/shared';
import type { TowerType } from '../config/towers';
import type { PlacementResult } from '../systems/TowerSystem';
import type { Gameplay } from './createGameplay';
import { GameLoop, type FrameScheduler } from './GameLoop';
import { GameStateMachine, type StateChangeListener } from './GameStateMachine';

export type { GameSystem } from './GameSystem';

export type PlaceTowerResult = PlacementResult | { ok: false; reason: 'not-allowed' };

const BUILD_STATES: ReadonlySet<GameState> = new Set([GameState.Preparing, GameState.Playing]);

/** Read-only view of the world. Implemented by the PixiJS layer, or a no-op in tests. */
export interface Renderer {
  render(alpha: number): void;
  destroy(): void;
}

export interface GameEngineDeps {
  scheduler: FrameScheduler;
  renderer: Renderer;
  gameplay: Gameplay;
  stateMachine?: GameStateMachine;
  stepMs?: number;
}

/** Coordinates the loop, the state machine, the systems and the renderer. */
export class GameEngine {
  private readonly loop: GameLoop;
  private readonly renderer: Renderer;
  readonly gameplay: Gameplay;
  readonly stateMachine: GameStateMachine;
  private elapsedSeconds = 0;
  private unsubscribe: (() => void) | null;

  constructor(deps: GameEngineDeps) {
    this.renderer = deps.renderer;
    this.gameplay = deps.gameplay;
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

  /** Simulated wave time in seconds; advances only while PLAYING. */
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

  /** Builds a tower while the player is allowed to (PREPARING or PLAYING). */
  placeTower(type: TowerType, cell: GridPoint): PlaceTowerResult {
    if (!BUILD_STATES.has(this.state)) return { ok: false, reason: 'not-allowed' };
    return this.gameplay.towers.place(type, cell);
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
    if (this.state !== GameState.Playing) return;
    this.elapsedSeconds += dtSeconds;
    for (const system of this.gameplay.systems) system.update(dtSeconds);
  };
}
