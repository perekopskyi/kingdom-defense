import { GameState } from '@kd/shared';
import { useGameStore } from '../stores/gameStore';
import { SoundToggle } from './SoundToggle';

interface Props {
  onStartWave: () => void;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
}

export function GameControls({ onStartWave, onTogglePause, onCycleSpeed }: Props) {
  const gameState = useGameStore((s) => s.gameState);
  const wave = useGameStore((s) => s.wave);
  const speed = useGameStore((s) => s.speed);
  return (
    <div className="controls">
      <SoundToggle />
      <button
        type="button"
        className="icon-button"
        onClick={onCycleSpeed}
        aria-label={`Game speed ×${speed}`}
        title="Game speed (F)"
      >
        ×{speed}
      </button>
      {gameState === GameState.Preparing && (
        <button type="button" className="primary" onClick={onStartWave}>
          {wave === 0 ? 'Start first wave' : 'Next wave'}
        </button>
      )}
      <button type="button" onClick={onTogglePause} aria-label="Pause">
        Pause
      </button>
    </div>
  );
}
