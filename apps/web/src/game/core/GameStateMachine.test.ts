import { describe, expect, it, vi } from 'vitest';
import { GameState } from '@kd/shared';
import { GameStateMachine, InvalidTransitionError } from './GameStateMachine';

describe('GameStateMachine', () => {
  it('starts in MENU', () => {
    expect(new GameStateMachine().state).toBe(GameState.Menu);
  });

  it('follows the main game flow', () => {
    const fsm = new GameStateMachine();
    fsm.transition(GameState.Preparing);
    fsm.transition(GameState.Playing);
    fsm.transition(GameState.WaveCompleted);
    fsm.transition(GameState.Preparing);
    fsm.transition(GameState.Playing);
    fsm.transition(GameState.Victory);
    expect(fsm.state).toBe(GameState.Victory);
  });

  it('rejects transitions that are not allowed', () => {
    const fsm = new GameStateMachine();
    expect(() => fsm.transition(GameState.Playing)).toThrow(InvalidTransitionError);
    expect(() => fsm.transition(GameState.Victory)).toThrow(InvalidTransitionError);
    expect(fsm.state).toBe(GameState.Menu);
  });

  it('cannot pause from MENU or end states', () => {
    const fsm = new GameStateMachine();
    expect(() => fsm.pause()).toThrow(InvalidTransitionError);
    fsm.transition(GameState.Preparing);
    fsm.transition(GameState.Playing);
    fsm.transition(GameState.Defeat);
    expect(fsm.canPause).toBe(false);
  });

  it.each([GameState.Preparing, GameState.Playing])('resumes to %s after pause', (state) => {
    const fsm = new GameStateMachine();
    fsm.transition(GameState.Preparing);
    if (state === GameState.Playing) fsm.transition(GameState.Playing);
    fsm.pause();
    expect(fsm.state).toBe(GameState.Paused);
    fsm.resume();
    expect(fsm.state).toBe(state);
  });

  it('rejects resume when not paused', () => {
    const fsm = new GameStateMachine(GameState.Playing);
    expect(() => fsm.resume()).toThrow(InvalidTransitionError);
  });

  it('notifies subscribers and supports unsubscribe', () => {
    const fsm = new GameStateMachine();
    const listener = vi.fn();
    const unsubscribe = fsm.subscribe(listener);
    fsm.transition(GameState.Preparing);
    expect(listener).toHaveBeenCalledWith(GameState.Preparing, GameState.Menu);
    unsubscribe();
    fsm.transition(GameState.Playing);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
