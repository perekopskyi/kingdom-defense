export interface EconomyConfig {
  readonly startingGold: number;
  /** Share of everything spent on a tower that selling returns. */
  readonly sellRefundRatio: number;
  readonly baseHealth: number;
  /** Seconds the WAVE_COMPLETED banner stays before returning to PREPARING. */
  readonly waveCompletedPause: number;
  /** Seconds after a wave is cleared before the next one starts on its own. */
  readonly nextWaveDelay: number;
}

export const ECONOMY: EconomyConfig = {
  startingGold: 220,
  sellRefundRatio: 0.7,
  baseHealth: 20,
  waveCompletedPause: 2,
  nextWaveDelay: 20,
};
