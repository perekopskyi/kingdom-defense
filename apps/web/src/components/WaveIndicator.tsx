import { useGameStore } from '../stores/gameStore';
import { PixelIcon } from './PixelIcon';
import { ICONS } from '../game/art/sprites/icons';

export function WaveIndicator() {
  const wave = useGameStore((s) => s.wave);
  const total = useGameStore((s) => s.totalWaves);
  const boss = useGameStore((s) => s.bossWave);
  return (
    <span className="stat" data-testid="wave">
      <PixelIcon rows={ICONS.wave} />
      Wave {wave}/{total}
      {boss && wave > 0 && (
        <span className="boss-tag">
          <PixelIcon rows={ICONS.skull} scale={1.5} />
          Boss
        </span>
      )}
    </span>
  );
}
