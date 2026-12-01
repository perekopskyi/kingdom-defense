import { GameState } from '@kd/shared';
import { useGameStore } from '../stores/gameStore';

/** Short status line in the middle of the screen between waves. */
export function WaveBanner() {
  const gameState = useGameStore((s) => s.gameState);
  const wave = useGameStore((s) => s.wave);
  const bonus = useGameStore((s) => s.lastWaveBonus);
  const buildType = useGameStore((s) => s.buildType);

  if (gameState === GameState.WaveCompleted) {
    return (
      <p className="banner" role="status">
        Wave {wave} cleared! +{bonus} gold
      </p>
    );
  }
  if (gameState === GameState.Preparing && wave === 0 && !buildType) {
    return (
      <p className="banner subtle" role="status">
        Pick a tower below (keys 1–4) and click a grass cell to build
      </p>
    );
  }
  return null;
}
