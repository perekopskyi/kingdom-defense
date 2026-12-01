import { create } from 'zustand';
import { GameState } from '@kd/shared';
import { DEFAULT_BASE_HEALTH } from '../game/core/World';

/** UI-facing snapshot of the game. Per-entity state never goes here. */
interface GameUiState {
  gameState: GameState;
  baseHealth: number;
  maxBaseHealth: number;
  setGameState: (state: GameState) => void;
  setBaseHealth: (health: number, max: number) => void;
}

export const useGameStore = create<GameUiState>()((set) => ({
  gameState: GameState.Menu,
  baseHealth: DEFAULT_BASE_HEALTH,
  maxBaseHealth: DEFAULT_BASE_HEALTH,
  setGameState: (gameState) => set({ gameState }),
  setBaseHealth: (baseHealth, maxBaseHealth) => set({ baseHealth, maxBaseHealth }),
}));
