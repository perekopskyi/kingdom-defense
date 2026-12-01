import { GameState } from '@kd/shared';

const TRANSITIONS: Readonly<Record<GameState, readonly GameState[]>> = {
  [GameState.Menu]: [GameState.Preparing],
  [GameState.Preparing]: [GameState.Playing, GameState.Paused, GameState.Menu],
  [GameState.Playing]: [
    GameState.Paused,
    GameState.WaveCompleted,
    GameState.Victory,
    GameState.Defeat,
  ],
  [GameState.Paused]: [GameState.Preparing, GameState.Playing, GameState.Menu],
  [GameState.WaveCompleted]: [GameState.Preparing, GameState.Paused, GameState.Menu],
  [GameState.Victory]: [GameState.Menu, GameState.Preparing],
  [GameState.Defeat]: [GameState.Menu, GameState.Preparing],
};

const PAUSABLE: ReadonlySet<GameState> = new Set([
  GameState.Preparing,
  GameState.Playing,
  GameState.WaveCompleted,
]);

export type StateChangeListener = (next: GameState, previous: GameState) => void;

export class InvalidTransitionError extends Error {
  constructor(from: GameState, to: GameState) {
    super(`Invalid game state transition: ${from} -> ${to}`);
    this.name = 'InvalidTransitionError';
  }
}

/** Owns the current game state and rejects transitions the design does not allow. */
export class GameStateMachine {
  private current: GameState;
  private resumeTo: GameState | null = null;
  private readonly listeners = new Set<StateChangeListener>();

  constructor(initial: GameState = GameState.Menu) {
    this.current = initial;
  }

  get state(): GameState {
    return this.current;
  }

  canTransition(to: GameState): boolean {
    return TRANSITIONS[this.current].includes(to);
  }

  transition(to: GameState): void {
    if (to === GameState.Paused) {
      this.pause();
      return;
    }
    if (this.current === GameState.Paused && to === this.resumeTo) {
      this.resume();
      return;
    }
    this.set(to);
  }

  get canPause(): boolean {
    return PAUSABLE.has(this.current);
  }

  pause(): void {
    if (!this.canPause) throw new InvalidTransitionError(this.current, GameState.Paused);
    this.resumeTo = this.current;
    this.set(GameState.Paused);
  }

  /** Returns to the state that was active before `pause()`. */
  resume(): void {
    if (this.current !== GameState.Paused || this.resumeTo === null) {
      throw new InvalidTransitionError(this.current, this.resumeTo ?? GameState.Playing);
    }
    const target = this.resumeTo;
    this.resumeTo = null;
    this.set(target, true);
  }

  subscribe(listener: StateChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private set(to: GameState, force = false): void {
    if (!force && !this.canTransition(to)) throw new InvalidTransitionError(this.current, to);
    const previous = this.current;
    this.current = to;
    if (previous === GameState.Paused) this.resumeTo = null;
    for (const listener of this.listeners) listener(to, previous);
  }
}
