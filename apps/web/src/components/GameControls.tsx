import { GameState } from '@kd/shared';

interface Props {
  gameState: GameState;
  baseHealth: number;
  maxBaseHealth: number;
  onStartWave: () => void;
  onTogglePause: () => void;
}

export function GameControls({
  gameState,
  baseHealth,
  maxBaseHealth,
  onStartWave,
  onTogglePause,
}: Props) {
  const paused = gameState === GameState.Paused;
  return (
    <div className="hud">
      <span className="hud-health" data-testid="base-health" title="Base health">
        ♥ {baseHealth}/{maxBaseHealth}
      </span>
      <span className="hud-state" data-testid="game-state">
        {gameState}
      </span>
      {gameState === GameState.Preparing && (
        <button type="button" onClick={onStartWave}>
          Start wave
        </button>
      )}
      <button type="button" onClick={onTogglePause}>
        {paused ? 'Resume' : 'Pause'}
      </button>
    </div>
  );
}
