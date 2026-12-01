import { describe, expect, it, vi } from 'vitest';
import { GameState } from '@kd/shared';
import { GameEngine, type GameSystem, type Renderer } from './GameEngine';
import { ManualScheduler } from '../testing/ManualScheduler';
import { createTestGameplay } from '../testing/fixtures';
import type { Gameplay } from './createGameplay';

function setup(gameplay: Gameplay = createTestGameplay()) {
  const scheduler = new ManualScheduler();
  const renderer: Renderer = { render: vi.fn(), destroy: vi.fn() };
  const system: GameSystem = { update: vi.fn() };
  gameplay.systems.push(system);
  const engine = new GameEngine({
    scheduler,
    renderer,
    gameplay,
    stepMs: 10,
    waveCompletedPause: 0.5,
  });
  engine.start();
  scheduler.tick(0);
  /** Advances simulated time in 50 ms frames. */
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) scheduler.tick(50);
  };
  return { scheduler, renderer, system, engine, gameplay, run };
}

function killAll(gameplay: Gameplay) {
  for (const enemy of gameplay.world.enemies) enemy.health.current = 0;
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

  it('goes PLAYING → WAVE_COMPLETED → PREPARING when a wave is cleared', () => {
    const { engine, gameplay, run } = setup();
    engine.startGame();
    engine.startWave();
    expect(gameplay.waves.currentWave).toBe(1);
    run(1);
    killAll(gameplay);
    run(0.1);
    expect(engine.state).toBe(GameState.WaveCompleted);
    run(0.6);
    expect(engine.state).toBe(GameState.Preparing);
    engine.startWave();
    expect(gameplay.waves.currentWave).toBe(2);
  });

  it('counts down after a cleared wave and then starts the next one on its own', () => {
    const { engine, gameplay, run } = setup();
    const shown: (number | null)[] = [];
    engine.onCountdown((seconds) => shown.push(seconds));
    engine.startGame();
    engine.startWave();
    run(1);
    expect(engine.nextWaveIn).toBeNull();
    killAll(gameplay);
    run(0.1);
    expect(engine.nextWaveIn).toBe(20);
    run(15);
    expect(engine.state).toBe(GameState.Preparing);
    expect(engine.nextWaveIn).toBe(5);
    run(5.1);
    expect(engine.state).toBe(GameState.Playing);
    expect(gameplay.waves.currentWave).toBe(2);
    expect(engine.nextWaveIn).toBeNull();
    expect(shown.slice(0, 3)).toEqual([20, 19, 18]);
    expect(shown.at(-1)).toBeNull();
  });

  it('stops the countdown while paused and clears it when the player starts the wave', () => {
    const { engine, gameplay, run } = setup();
    engine.startGame();
    expect(engine.nextWaveIn).toBeNull();
    run(30);
    expect(engine.state).toBe(GameState.Preparing);
    engine.startWave();
    run(1);
    killAll(gameplay);
    run(3);
    const left = engine.nextWaveIn;
    engine.pause();
    run(30);
    expect(engine.nextWaveIn).toBe(left);
    engine.resume();
    engine.startWave();
    expect(engine.nextWaveIn).toBeNull();
  });

  it('declares VICTORY after the last wave is cleared', () => {
    const { engine, gameplay, run } = setup();
    engine.startGame();
    for (let wave = 0; wave < 2; wave++) {
      engine.startWave();
      run(1);
      killAll(gameplay);
      run(1);
    }
    expect(engine.state).toBe(GameState.Victory);
  });

  it('declares DEFEAT when the base falls', () => {
    const { engine, gameplay, run } = setup(createTestGameplay({ economy: { baseHealth: 1 } }));
    engine.startGame();
    engine.startWave();
    run(15);
    expect(gameplay.world.baseHealth).toBe(0);
    expect(engine.state).toBe(GameState.Defeat);
  });

  it('starts a fresh game after DEFEAT', () => {
    const { engine, gameplay, run } = setup(createTestGameplay({ economy: { baseHealth: 1 } }));
    engine.startGame();
    engine.placeTower('archer', { col: 0, row: 0 });
    engine.startWave();
    run(15);
    expect(engine.state).toBe(GameState.Defeat);

    engine.startGame();

    expect(engine.state).toBe(GameState.Preparing);
    expect(gameplay.world.towers).toHaveLength(0);
    expect(gameplay.world.enemies).toHaveLength(0);
    expect(gameplay.world.baseHealth).toBe(1);
    expect(gameplay.economy.gold).toBe(1000);
    expect(gameplay.waves.currentWave).toBe(0);
    expect(gameplay.map.isBuildable({ col: 0, row: 0 })).toBe(true);
  });

  it('allows building, upgrading and selling only in build states', () => {
    const { engine } = setup();
    const cell = { col: 2, row: 0 };
    expect(engine.placeTower('archer', cell)).toEqual({ ok: false, reason: 'not-allowed' });
    engine.startGame();
    const placed = engine.placeTower('archer', cell);
    if (!placed.ok) throw new Error('placement failed');
    engine.startWave();
    expect(engine.upgradeTower(placed.tower.id).ok).toBe(true);
    engine.pause();
    expect(engine.sellTower(placed.tower.id)).toEqual({ ok: false, reason: 'not-allowed' });
    engine.resume();
    expect(engine.sellTower(placed.tower.id).ok).toBe(true);
  });

  it('quits to the menu from pause and refuses invalid commands', () => {
    const { engine } = setup();
    expect(() => engine.startWave()).toThrow();
    engine.startGame();
    expect(() => engine.startGame()).toThrow();
    engine.pause();
    expect(() => engine.startWave()).toThrow();
    engine.quitToMenu();
    expect(engine.state).toBe(GameState.Menu);
  });

  it('plays faster at a higher speed', () => {
    const { scheduler, engine } = setup();
    engine.startGame();
    engine.startWave();
    engine.setSpeed(2);
    scheduler.tick(100);
    expect(engine.speed).toBe(2);
    expect(engine.time).toBeCloseTo(0.2);
  });

  it('stops the loop and releases the renderer on destroy', () => {
    const { scheduler, renderer, engine } = setup();
    engine.destroy();
    expect(engine.isRunning).toBe(false);
    expect(scheduler.pendingCount).toBe(0);
    expect(renderer.destroy).toHaveBeenCalledOnce();
  });
});
