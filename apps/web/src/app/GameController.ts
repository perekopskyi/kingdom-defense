import { GameState, type GridPoint } from '@kd/shared';
import type { GameEngine } from '../game/core/GameEngine';
import type { PixiRenderer } from '../game/rendering/PixiRenderer';
import { TOWER_TYPES, type TowerType } from '../game/config/towers';
import type { EntityId } from '../game/entities/Entity';
import type { SoundManager } from '../game/audio/SoundManager';
import { useGameStore, type GameUiState } from '../stores/gameStore';
import { useSettingsStore } from '../stores/settingsStore';

export const PLAYER_SPEEDS: readonly number[] = [1, 2, 3];

/**
 * Glue between the engine and React: turns UI intents into engine commands,
 * and engine events into coarse store updates. Holds no game state of its own
 * beyond the current UI selection.
 */
export class GameController {
  private readonly cleanups: (() => void)[] = [];

  constructor(
    private readonly engine: GameEngine,
    private readonly renderer: PixiRenderer,
    private readonly sound: SoundManager | null = null,
    private readonly store = useGameStore,
  ) {
    const { world, economy, waves } = engine.gameplay;
    renderer.onCellClick = (cell) => this.handleCellClick(cell);

    this.set({
      gameState: engine.state,
      gold: economy.gold,
      baseHealth: world.baseHealth,
      maxBaseHealth: world.maxBaseHealth,
      wave: waves.currentWave,
      totalWaves: waves.totalWaves,
      speed: engine.speed,
      nextWaveIn: engine.nextWaveIn,
    });

    if (sound) {
      const applySettings = ({
        soundEnabled,
        volume,
      }: {
        soundEnabled: boolean;
        volume: number;
      }) => {
        sound.enabled = soundEnabled;
        sound.volume = volume;
      };
      applySettings(useSettingsStore.getState());
      this.cleanups.push(sound.attach(world), useSettingsStore.subscribe(applySettings));
    }

    this.cleanups.push(
      engine.onCountdown((nextWaveIn) => this.set({ nextWaveIn })),
      engine.onStateChange((next) => {
        this.set({ gameState: next });
        renderer.setPaused(next === GameState.Paused);
        if (next === GameState.Victory) sound?.play('victory');
        if (next === GameState.Defeat) sound?.play('defeat');
        if (!engine.canBuild && next !== GameState.Paused) this.clearSelection();
      }),
      world.events.on('goldChanged', ({ gold }) => {
        this.set({ gold });
        this.refreshSelectedTower();
        renderer.refreshHighlight();
      }),
      world.events.on('enemyReachedBase', ({ baseHealth }) => this.set({ baseHealth })),
      world.events.on('waveStarted', ({ wave, boss }) => this.set({ wave, bossWave: boss })),
      world.events.on('waveCompleted', ({ bonusGold }) => this.set({ lastWaveBonus: bonusGold })),
      world.events.on('towerUpgraded', () => this.refreshSelectedTower()),
      world.events.on('towerSold', ({ tower }) => {
        if (this.store.getState().selectedTower?.id === tower.id) this.selectTower(null);
      }),
      world.events.on('bossSpawned', () =>
        this.set({ bossAlert: this.store.getState().bossAlert + 1 }),
      ),
      world.events.on('reset', () =>
        this.set({ baseHealth: world.baseHealth, wave: 0, bossWave: false, lastWaveBonus: 0 }),
      ),
    );
  }

  startGame(): void {
    this.clearSelection();
    this.engine.startGame();
  }

  startWave(): void {
    if (this.engine.state === GameState.Preparing) this.engine.startWave();
  }

  togglePause(): void {
    this.engine.togglePause();
  }

  /** Cycles the player-facing game speed ×1 → ×2 → ×3 → ×1. */
  cycleSpeed(): void {
    const next =
      PLAYER_SPEEDS[(PLAYER_SPEEDS.indexOf(this.engine.speed) + 1) % PLAYER_SPEEDS.length]!;
    this.setSpeed(next);
  }

  setSpeed(speed: number): void {
    this.engine.setSpeed(speed);
    this.set({ speed });
  }

  quitToMenu(): void {
    this.clearSelection();
    this.engine.quitToMenu();
  }

  selectBuildType(type: TowerType | null): void {
    const next = this.store.getState().buildType === type ? null : type;
    this.set({ buildType: next, selectedTower: null });
    this.renderer.setSelectedTower(null);
    this.renderer.setBuildPreview(next);
  }

  selectTower(id: EntityId | null): void {
    const info = id === null ? null : this.engine.gameplay.towers.info(id);
    this.set({ selectedTower: info, buildType: null });
    this.renderer.setBuildPreview(null);
    this.renderer.setSelectedTower(info?.id ?? null);
  }

  upgradeSelected(): void {
    const tower = this.store.getState().selectedTower;
    if (tower && !this.engine.upgradeTower(tower.id).ok) this.sound?.play('denied', 0.6);
  }

  sellSelected(): void {
    const tower = this.store.getState().selectedTower;
    if (tower) this.engine.sellTower(tower.id);
  }

  /** Keyboard shortcuts. Returns true when the key was handled. */
  handleKey(code: string): boolean {
    const state = this.engine.state;
    if (state === GameState.Menu) return false;

    const digit = /^Digit([1-9])$/.exec(code)?.[1];
    if (digit) {
      const type = TOWER_TYPES[Number(digit) - 1];
      if (type && this.engine.canBuild) this.selectBuildType(type);
      return type !== undefined;
    }
    switch (code) {
      case 'Escape': {
        const { buildType, selectedTower } = this.store.getState();
        if (buildType || selectedTower) this.clearSelection();
        else this.togglePause();
        return true;
      }
      case 'KeyP':
        this.togglePause();
        return true;
      case 'KeyF':
        this.cycleSpeed();
        return true;
      case 'KeyM':
        useSettingsStore.getState().toggleSound();
        return true;
      case 'Space':
      case 'Enter':
        if (state === GameState.Preparing) this.startWave();
        else this.togglePause();
        return true;
      case 'KeyU':
        this.upgradeSelected();
        return true;
      case 'KeyS':
        this.sellSelected();
        return true;
      default:
        return false;
    }
  }

  destroy(): void {
    for (const cleanup of this.cleanups) cleanup();
    this.cleanups.length = 0;
    this.renderer.onCellClick = null;
  }

  private handleCellClick(cell: GridPoint): void {
    if (!this.engine.canBuild) return;
    const occupant = this.engine.gameplay.map.occupantAt(cell);
    if (occupant !== undefined) {
      this.selectTower(occupant);
      return;
    }
    const { buildType } = this.store.getState();
    if (!buildType) {
      this.selectTower(null);
      return;
    }
    const result = this.engine.placeTower(buildType, cell);
    if (!result.ok) this.sound?.play('denied', 0.6);
  }

  private clearSelection(): void {
    this.set({ buildType: null, selectedTower: null });
    this.renderer.setBuildPreview(null);
    this.renderer.setSelectedTower(null);
  }

  private refreshSelectedTower(): void {
    const selected = this.store.getState().selectedTower;
    if (selected) this.set({ selectedTower: this.engine.gameplay.towers.info(selected.id) });
  }

  private set(partial: Partial<GameUiState>): void {
    this.store.setState(partial);
  }
}
