import { ENEMIES_PER_WAVE, MAX_BASE_HEALTH, TOTAL_ENEMIES, TOTAL_WAVES } from '../constants/game';

export type GameResult = 'victory' | 'defeat';

export interface GameOutcome {
  readonly result: GameResult;
  readonly wavesCompleted: number;
  readonly enemiesKilled: number;
  readonly baseHealth: number;
}

export const SCORE_RULES = {
  perKill: 10,
  perWave: 100,
  victoryBonus: 1000,
  perBaseHealthOnVictory: 50,
} as const;

/** Score is derived from the outcome, never sent by the client. */
export function calculateScore(outcome: GameOutcome): number {
  const { perKill, perWave, victoryBonus, perBaseHealthOnVictory } = SCORE_RULES;
  let score = outcome.enemiesKilled * perKill + outcome.wavesCompleted * perWave;
  if (outcome.result === 'victory') {
    score += victoryBonus + outcome.baseHealth * perBaseHealthOnVictory;
  }
  return score;
}

export const MAX_SCORE = calculateScore({
  result: 'victory',
  wavesCompleted: TOTAL_WAVES,
  enemiesKilled: TOTAL_ENEMIES,
  baseHealth: MAX_BASE_HEALTH,
});

/** Most enemies that can have spawned by the time `wavesCompleted` waves are cleared. */
export function maxKillsFor(wavesCompleted: number): number {
  const wavesReached = Math.min(wavesCompleted + 1, ENEMIES_PER_WAVE.length);
  return ENEMIES_PER_WAVE.slice(0, wavesReached).reduce((sum, count) => sum + count, 0);
}

export type OutcomeError =
  | 'waves-out-of-range'
  | 'victory-requires-all-waves'
  | 'victory-requires-base-health'
  | 'defeat-requires-unfinished-waves'
  | 'defeat-requires-fallen-base'
  | 'base-health-out-of-range'
  | 'too-many-kills';

/** Checks that an outcome is internally consistent with the game rules. */
export function validateOutcome(outcome: GameOutcome): OutcomeError | null {
  const { result, wavesCompleted, enemiesKilled, baseHealth } = outcome;
  if (wavesCompleted < 0 || wavesCompleted > TOTAL_WAVES) return 'waves-out-of-range';
  if (baseHealth < 0 || baseHealth > MAX_BASE_HEALTH) return 'base-health-out-of-range';
  if (result === 'victory') {
    if (wavesCompleted !== TOTAL_WAVES) return 'victory-requires-all-waves';
    if (baseHealth < 1) return 'victory-requires-base-health';
  } else {
    if (wavesCompleted >= TOTAL_WAVES) return 'defeat-requires-unfinished-waves';
    if (baseHealth !== 0) return 'defeat-requires-fallen-base';
  }
  if (enemiesKilled < 0 || enemiesKilled > maxKillsFor(wavesCompleted)) return 'too-many-kills';
  return null;
}
