import { GameState } from '@kd/shared';

interface Props {
  gameState: GameState;
  onStartWave: () => void;
  onTogglePause: () => void;
}

export function GameControls({ gameState, onStartWave, onTogglePause }: Props) {
  const paused = gameState === GameState.Paused;
  return (
    <div className="hud">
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
