import type { GameplayOptions } from '../game/core/createGameplay';
import type { WaveConfig } from '../game/config/waves';

/** Two quick waves for end-to-end tests and manual checks. */
const SHORT_WAVES: readonly WaveConfig[] = [
  { healthMultiplier: 1, bonusGold: 20, groups: [{ enemy: 'basic', count: 3, interval: 0.8 }] },
  { healthMultiplier: 1, bonusGold: 0, groups: [{ enemy: 'fast', count: 3, interval: 0.6 }] },
];

/** One wave with every enemy type, the boss last, for checking art and effects by eye. */
const SHOWCASE_WAVES: readonly WaveConfig[] = [
  {
    healthMultiplier: 1,
    bonusGold: 0,
    groups: [
      { enemy: 'basic', count: 2, interval: 0.8 },
      { enemy: 'fast', count: 2, interval: 0.6, delay: 1.5 },
      { enemy: 'tank', count: 2, interval: 1, delay: 3 },
      { enemy: 'flying', count: 2, interval: 0.8, delay: 4.5 },
      { enemy: 'boss', count: 1, interval: 1, delay: 6 },
    ],
  },
];

export interface DevScenario {
  gameplay: GameplayOptions;
  speed: number | null;
  /** Seconds before the next wave starts on its own. */
  nextWaveDelay: number | null;
}

/**
 * Development-only URL switches, e.g. `/?waves=short&speed=4&baseHealth=1`.
 * `waves=showcase` sends every enemy type, boss included, in a single wave; `gold=` sets
 * the starting gold; `nextWave=` sets the seconds before the next wave starts on its own.
 * Production builds ignore them: `import.meta.env.DEV` is false there, so this is tree-shaken.
 */
export function readDevScenario(search = globalThis.location?.search ?? ''): DevScenario {
  const none: DevScenario = { gameplay: {}, speed: null, nextWaveDelay: null };
  if (!import.meta.env.DEV) return none;
  const params = new URLSearchParams(search);
  const gameplay: GameplayOptions = {};
  if (params.get('waves') === 'short') gameplay.waves = SHORT_WAVES;
  if (params.get('waves') === 'showcase') gameplay.waves = SHOWCASE_WAVES;
  const baseHealth = Number(params.get('baseHealth'));
  const gold = Number(params.get('gold'));
  const economy = {
    ...(Number.isInteger(baseHealth) && baseHealth > 0 && { baseHealth }),
    ...(Number.isInteger(gold) && gold > 0 && { startingGold: gold }),
  };
  if (Object.keys(economy).length > 0) gameplay.economy = economy;
  const speed = Number(params.get('speed'));
  const nextWave = Number(params.get('nextWave'));
  return {
    gameplay,
    speed: speed > 0 && speed <= 16 ? speed : null,
    nextWaveDelay: params.has('nextWave') && nextWave > 0 ? nextWave : null,
  };
}
