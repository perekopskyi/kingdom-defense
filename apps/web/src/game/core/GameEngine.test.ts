import { describe, expect, it, vi } from 'vitest';
import { GameState } from '@kd/shared';
import { GameEngine, type GameSystem, type Renderer } from './GameEngine';
import { ManualScheduler } from '../testing/ManualScheduler';

function setup() {
  const scheduler = new ManualScheduler();
  const renderer: Renderer = { render: vi.fn(), destroy: vi.fn() };
  const system: GameSystem = { update: vi.fn() };
  const engine = new GameEngine({ scheduler, renderer, systems: [system], stepMs: 10 });
  engine.start();
  scheduler.tick(0);
  return { scheduler, renderer, system, engine };
}

describe('GameEngine', () => {
  it('updates systems on every fixed step and renders every frame', () => {
    const { scheduler, renderer, system } = setup();
    scheduler.tick(30);
    expect(system.update).toHaveBeenCalledTimes(3);
    expect(renderer.render).toHaveBeenCalledTimes(2);
  });

  it('drives the state machine through a game', () => {
    const { engine } = setup();
    engine.startGame();
    expect(engine.state).toBe(GameState.Preparing);
    engine.startWave();
    expect(engine.state).toBe(GameState.Playing);
  });

  it('freezes simulated time while paused and resumes it', () => {
    const { scheduler, engine } = setup();
    engine.startGame();
    engine.startWave();
    scheduler.tick(100);
    const before = engine.time;

    engine.togglePause();
    expect(engine.state).toBe(GameState.Paused);
    scheduler.tick(500);
    expect(engine.time).toBe(before);

    engine.togglePause();
    expect(engine.state).toBe(GameState.Playing);
    scheduler.tick(100);
    expect(engine.time).toBeGreaterThan(before);
  });

  it('ignores togglePause in MENU', () => {
    const { engine } = setup();
    engine.togglePause();
    expect(engine.state).toBe(GameState.Menu);
  });

  it('stops the loop and releases the renderer on destroy', () => {
    const { scheduler, renderer, engine } = setup();
    engine.destroy();
    expect(engine.isRunning).toBe(false);
    expect(scheduler.pendingCount).toBe(0);
    expect(renderer.destroy).toHaveBeenCalledOnce();
  });
});
