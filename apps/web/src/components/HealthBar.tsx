import { useGameStore } from '../stores/gameStore';

export function HealthBar() {
  const health = useGameStore((s) => s.baseHealth);
  const max = useGameStore((s) => s.maxBaseHealth);
  const ratio = max > 0 ? health / max : 0;
  return (
    <span className="stat stat-health" title="Base health" data-testid="base-health">
      <span aria-hidden="true">♥</span>
      <span
        className="health-bar"
        role="meter"
        aria-label="Base health"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={health}
      >
        <span className="health-bar-fill" style={{ width: `${ratio * 100}%` }} />
      </span>
      {health}/{max}
    </span>
  );
}
