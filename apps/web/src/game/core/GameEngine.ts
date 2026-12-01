import { GameState, type GridPoint } from '@kd/shared';
import type { TowerType } from '../config/towers';
import { ECONOMY } from '../config/economy';
import type { EntityId } from '../entities/Entity';
import type { PlacementResult, SellResult, UpgradeResult } from '../systems/TowerSystem';
import type { Gameplay } from './createGameplay';
import { GameLoop, type FrameScheduler } from './GameLoop';
import { GameStateMachine, type StateChangeListener } from './GameStateMachine';

export type { GameSystem } from './GameSystem';

type NotAllowed = { ok: false; reason: 'not-allowed' };
export type PlaceTowerResult = PlacementResult | NotAllowed;
export type UpgradeTowerResult = UpgradeResult | NotAllowed;
export type SellTowerResult = SellResult | NotAllowed;

/** States in which the player may build, upgrade and sell. */
const BUILD_STATES: ReadonlySet<GameState> = new Set([
  GameState.Preparing,
  GameState.Playing,
  GameState.WaveCompleted,
]);

const NEW_GAME_STATES: ReadonlySet<GameState> = new Set([
  GameState.Menu,
  GameState.Victory,
  GameState.Defeat,
]);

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
  /** Seconds spent in WAVE_COMPLETED before returning to PREPARING. */
  waveCompletedPause?: number;
  /** Seconds after a wave is cleared before the next one starts on its own. */
  nextWaveDelay?: number;
}

/** Whole seconds left until the next wave starts on its own, or null when none is due. */
export type CountdownListener = (seconds: number | null) => void;

/**
 * Coordinates the loop, the state machine, the systems and the renderer,
 * and enforces the game rules that span systems: wave flow, victory and defeat.
 */
export class GameEngine {
  private readonly loop: GameLoop;
  private readonly renderer: Renderer;
  readonly gameplay: Gameplay;
  readonly stateMachine: GameStateMachine;
  private readonly waveCompletedPause: number;
  private waveCompletedTimer = 0;
  private readonly nextWaveDelay: number;
  /** Game seconds until the next wave starts on its own; null before the first wave. */
  private nextWaveTimer: number | null = null;
  private shownCountdown: number | null = null;
  private readonly countdownListeners = new Set<CountdownListener>();
  private elapsedSeconds = 0;
  private unsubscribe: (() => void) | null;

  constructor(deps: GameEngineDeps) {
    this.renderer = deps.renderer;
    this.gameplay = deps.gameplay;
    this.stateMachine = deps.stateMachine ?? new GameStateMachine();
    this.waveCompletedPause = deps.waveCompletedPause ?? ECONOMY.waveCompletedPause;
    this.nextWaveDelay = deps.nextWaveDelay ?? ECONOMY.nextWaveDelay;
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

  /** Simulated play time in seconds; advances only while PLAYING. */
  get time(): number {
    return this.elapsedSeconds;
  }

  /** Whole seconds until the next wave starts on its own, or null when none is due. */
  get nextWaveIn(): number | null {
    return this.shownCountdown;
  }

  onCountdown(listener: CountdownListener): () => void {
    this.countdownListeners.add(listener);
    return () => this.countdownListeners.delete(listener);
  }

  get isRunning(): boolean {
    return this.loop.isRunning;
  }

  /** Simulation speed multiplier (1 = normal). */
  get speed(): number {
    return this.loop.timeScale;
  }

  setSpeed(speed: number): void {
    this.loop.timeScale = speed;
  }

  get canBuild(): boolean {
    return BUILD_STATES.has(this.state);
  }

  /** Starts rendering. Call once after construction. */
  start(): void {
    this.loop.start();
  }

  /** MENU, VICTORY or DEFEAT → PREPARING with a fresh world. */
  startGame(): void {
    if (!NEW_GAME_STATES.has(this.state)) {
      throw new Error(`Cannot start a new game from ${this.state}`);
    }
    this.gameplay.reset();
    this.elapsedSeconds = 0;
    this.setNextWaveTimer(null);
    this.stateMachine.transition(GameState.Preparing);
  }

  /** PREPARING → PLAYING: the next wave starts spawning. */
  startWave(): void {
    if (!this.stateMachine.canTransition(GameState.Playing) || this.state === GameState.Paused) {
      throw new Error(`Cannot start a wave from ${this.state}`);
    }
    this.setNextWaveTimer(null);
    this.gameplay.waves.startNextWave();
    this.stateMachine.transition(GameState.Playing);
  }

  placeTower(type: TowerType, cell: GridPoint): PlaceTowerResult {
    if (!this.canBuild) return { ok: false, reason: 'not-allowed' };
    return this.gameplay.towers.place(type, cell);
  }

  upgradeTower(id: EntityId): UpgradeTowerResult {
    if (!this.canBuild) return { ok: false, reason: 'not-allowed' };
    return this.gameplay.towers.upgrade(id);
  }

  sellTower(id: EntityId): SellTowerResult {
    if (!this.canBuild) return { ok: false, reason: 'not-allowed' };
    return this.gameplay.towers.sell(id);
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

  /** Abandons the current game (from PAUSED or an end screen). */
  quitToMenu(): void {
    this.setNextWaveTimer(null);
    this.stateMachine.transition(GameState.Menu);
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

  private readonly update = (dt: number): void => {
    switch (this.state) {
      case GameState.Playing:
        this.elapsedSeconds += dt;
        for (const system of this.gameplay.systems) system.update(dt);
        this.checkOutcome();
        break;
      case GameState.WaveCompleted:
        this.tickNextWave(dt);
        this.waveCompletedTimer -= dt;
        if (this.waveCompletedTimer <= 0) this.stateMachine.transition(GameState.Preparing);
        break;
      case GameState.Preparing:
        this.tickNextWave(dt);
        if (this.nextWaveTimer !== null && this.nextWaveTimer <= 0) this.startWave();
        break;
      default:
        break;
    }
  };

  private checkOutcome(): void {
    const { world, waves } = this.gameplay;
    if (world.baseHealth <= 0) {
      this.stateMachine.transition(GameState.Defeat);
    } else if (waves.phase === 'cleared') {
      if (waves.hasNextWave) {
        this.waveCompletedTimer = this.waveCompletedPause;
        this.setNextWaveTimer(this.nextWaveDelay);
        this.stateMachine.transition(GameState.WaveCompleted);
      } else {
        this.stateMachine.transition(GameState.Victory);
      }
    }
  }

  private tickNextWave(dt: number): void {
    if (this.nextWaveTimer !== null) this.setNextWaveTimer(Math.max(0, this.nextWaveTimer - dt));
  }

  private setNextWaveTimer(seconds: number | null): void {
    this.nextWaveTimer = seconds;
    const shown = seconds === null ? null : Math.ceil(seconds);
    if (shown === this.shownCountdown) return;
    this.shownCountdown = shown;
    for (const listener of this.countdownListeners) listener(shown);
  }
}
