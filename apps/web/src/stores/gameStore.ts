import { create } from 'zustand';
import { GameState, TOTAL_WAVES } from '@kd/shared';
import type { TowerType } from '../game/config/towers';
import type { TowerInfo } from '../game/systems/TowerSystem';
import { ECONOMY } from '../game/config/economy';

export type ScoreSave =
  | { state: 'idle' }
  | { state: 'saving' }
  | { state: 'saved'; score: number }
  | { state: 'signed-out' }
  | { state: 'error'; message: string };

/**
 * UI-facing snapshot of the game, written by GameController from engine events.
 * Coarse values only: per-entity state (enemies, projectiles) never goes here.
 */
export interface GameUiState {
  gameState: GameState;
  gold: number;
  baseHealth: number;
  maxBaseHealth: number;
  wave: number;
  totalWaves: number;
  bossWave: boolean;
  lastWaveBonus: number;
  buildType: TowerType | null;
  selectedTower: TowerInfo | null;
  /** Increments each time a boss spawns; the UI plays a warning when it changes. */
  bossAlert: number;
  /** Whether the finished game's result reached the server. */
  scoreSave: ScoreSave;
  speed: number;
  /** Whole seconds until the next wave starts on its own, or null when none is due. */
  nextWaveIn: number | null;
}

export const initialGameUiState: GameUiState = {
  gameState: GameState.Menu,
  gold: ECONOMY.startingGold,
  baseHealth: ECONOMY.baseHealth,
  maxBaseHealth: ECONOMY.baseHealth,
  wave: 0,
  totalWaves: TOTAL_WAVES,
  bossWave: false,
  lastWaveBonus: 0,
  buildType: null,
  selectedTower: null,
  bossAlert: 0,
  scoreSave: { state: 'idle' },
  speed: 1,
  nextWaveIn: null,
};

export const useGameStore = create<GameUiState>()(() => initialGameUiState);
