/** All game states from the specification, shared by client and server. */
export const GameState = {
  Menu: 'MENU',
  Preparing: 'PREPARING',
  Playing: 'PLAYING',
  Paused: 'PAUSED',
  WaveCompleted: 'WAVE_COMPLETED',
  Victory: 'VICTORY',
  Defeat: 'DEFEAT',
} as const;

export type GameState = (typeof GameState)[keyof typeof GameState];

export interface GridPoint {
  readonly col: number;
  readonly row: number;
}
