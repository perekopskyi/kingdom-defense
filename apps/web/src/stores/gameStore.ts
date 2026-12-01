import { create } from 'zustand';
import { GameState } from '@kd/shared';

/** UI-facing snapshot of the game. Per-entity state never goes here. */
interface GameUiState {
  gameState: GameState;
  setGameState: (state: GameState) => void;
}

export const useGameStore = create<GameUiState>()((set) => ({
  gameState: GameState.Menu,
  setGameState: (gameState) => set({ gameState }),
}));
