import { useGameStore } from '../stores/gameStore';

export function GoldCounter() {
  const gold = useGameStore((s) => s.gold);
  return (
    <span className="stat stat-gold" data-testid="gold" title="Gold">
      <span aria-hidden="true">●</span> {gold}
    </span>
  );
}
