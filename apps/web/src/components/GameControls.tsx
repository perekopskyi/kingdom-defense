import { GameState } from '@kd/shared';
import { useGameStore } from '../stores/gameStore';
import { SoundToggle } from './SoundToggle';

interface Props {
  onStartWave: () => void;
  onTogglePause: () => void;
}

export function GameControls({ onStartWave, onTogglePause }: Props) {
  const gameState = useGameStore((s) => s.gameState);
  const wave = useGameStore((s) => s.wave);
  return (
    <div className="controls">
      <SoundToggle />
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
