import { describe, expect, it, vi } from 'vitest';
import { GameState } from '@kd/shared';
import { GameEngine, type GameSystem, type Renderer } from './GameEngine';
import { ManualScheduler } from '../testing/ManualScheduler';
import { createTestGameplay } from '../testing/fixtures';

function setup() {
  const scheduler = new ManualScheduler();
  const renderer: Renderer = { render: vi.fn(), destroy: vi.fn() };
  const system: GameSystem = { update: vi.fn() };
  const gameplay = createTestGameplay();
  gameplay.systems.push(system);
  const engine = new GameEngine({ scheduler, renderer, gameplay, stepMs: 10 });
  engine.start();
  scheduler.tick(0);
  return { scheduler, renderer, system, engine };
}

describe('GameEngine', () => {
  it('renders every frame but runs systems only while PLAYING', () => {
    const { scheduler, renderer, system, engine } = setup();
    scheduler.tick(30);
    expect(system.update).not.toHaveBeenCalled();
    expect(renderer.render).toHaveBeenCalledTimes(2);

    engine.startGame();
    scheduler.tick(30);
    expect(system.update).not.toHaveBeenCalled();

    engine.startWave();
    scheduler.tick(30);
    expect(system.update).toHaveBeenCalledTimes(3);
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
    expect(before).toBeGreaterThan(0);

    engine.togglePause();
    expect(engine.state).toBe(GameState.Paused);
    scheduler.tick(500);
    expect(engine.time).toBe(before);

    engine.togglePause();
    expect(engine.state).toBe(GameState.Playing);
    scheduler.tick(100);
    expect(engine.time).toBeGreaterThan(before);
  });

  it('allows building only in PREPARING and PLAYING', () => {
    const { engine } = setup();
    const cell = { col: 2, row: 0 };
    expect(engine.placeTower('archer', cell)).toEqual({ ok: false, reason: 'not-allowed' });
    engine.startGame();
    expect(engine.placeTower('archer', cell).ok).toBe(true);
    engine.startWave();
    expect(engine.placeTower('archer', { col: 3, row: 0 }).ok).toBe(true);
    engine.pause();
    expect(engine.placeTower('archer', { col: 4, row: 0 })).toEqual({
      ok: false,
      reason: 'not-allowed',
    });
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
