import { GoldCounter } from './GoldCounter';
import { HealthBar } from './HealthBar';
import { WaveIndicator } from './WaveIndicator';
import { GameControls } from './GameControls';

interface Props {
  onStartWave: () => void;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
}

export function GameHUD(props: Props) {
  return (
    <header className="hud">
      <div className="hud-stats">
        <HealthBar />
        <GoldCounter />
        <WaveIndicator />
      </div>
      <GameControls {...props} />
    </header>
  );
}
