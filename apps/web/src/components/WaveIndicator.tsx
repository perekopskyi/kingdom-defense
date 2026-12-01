import { useGameStore } from '../stores/gameStore';

export function WaveIndicator() {
  const wave = useGameStore((s) => s.wave);
  const total = useGameStore((s) => s.totalWaves);
  const boss = useGameStore((s) => s.bossWave);
  return (
    <span className="stat" data-testid="wave">
      Wave {wave}/{total}
      {boss && wave > 0 && <span className="boss-tag">Boss</span>}
    </span>
  );
}
