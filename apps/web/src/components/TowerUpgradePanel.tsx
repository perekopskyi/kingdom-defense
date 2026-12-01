import { useGameStore } from '../stores/gameStore';

interface Props {
  onUpgrade: () => void;
  onSell: () => void;
  onClose: () => void;
}

export function TowerUpgradePanel({ onUpgrade, onSell, onClose }: Props) {
  const tower = useGameStore((s) => s.selectedTower);
  const gold = useGameStore((s) => s.gold);
  if (!tower) return null;
  const maxed = tower.upgradeCost === null;

  return (
    <aside className="panel side-panel" aria-label="Selected tower">
      <div className="side-panel-header">
        <h2>{tower.name}</h2>
        <button type="button" className="icon" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
      <p className="level">
        Level {tower.level}/{tower.maxLevel}
      </p>
      <dl className="stats">
        <dt>Damage</dt>
        <dd>{tower.damage}</dd>
        <dt>Range</dt>
        <dd>{tower.range} cells</dd>
        <dt>Attacks/s</dt>
        <dd>{tower.attacksPerSecond}</dd>
      </dl>
      <div className="side-panel-actions">
        <button
          type="button"
          className="primary"
          disabled={maxed || gold < (tower.upgradeCost ?? Infinity)}
          onClick={onUpgrade}
        >
          {maxed ? 'Max level' : `Upgrade ● ${tower.upgradeCost}`}
        </button>
        <button type="button" className="danger" onClick={onSell}>
          Sell ● {tower.sellValue}
        </button>
      </div>
    </aside>
  );
}
