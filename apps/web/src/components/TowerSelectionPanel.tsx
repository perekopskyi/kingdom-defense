import { TOWERS, TOWER_TYPES, type TowerType } from '../game/config/towers';
import { useGameStore } from '../stores/gameStore';
import { PixelIcon } from './PixelIcon';
import { ICONS } from '../game/art/sprites/icons';
import { towerIdle } from '../game/art/sprites/towers';

/** Each card shows its tower as built at level 1. */
const THUMBNAILS = Object.fromEntries(
  TOWER_TYPES.map((type) => [type, towerIdle(type, 1)[0]!]),
) as Record<TowerType, readonly string[]>;

interface Props {
  onSelect: (type: TowerType) => void;
}

export function TowerSelectionPanel({ onSelect }: Props) {
  const gold = useGameStore((s) => s.gold);
  const buildType = useGameStore((s) => s.buildType);
  return (
    <nav className="tower-bar" aria-label="Build towers">
      {TOWER_TYPES.map((type, i) => {
        const config = TOWERS[type];
        const cost = config.levels[0].cost;
        return (
          <button
            key={type}
            type="button"
            className={`tower-card tower-${type}`}
            aria-pressed={buildType === type}
            disabled={gold < cost}
            title={config.description}
            onClick={() => onSelect(type)}
          >
            <span className="tower-card-key">{i + 1}</span>
            <PixelIcon className="tower-card-art" rows={THUMBNAILS[type]} />
            <span className="tower-card-name">{config.name.replace(' Tower', '')}</span>
            <span className="tower-card-cost">
              <PixelIcon rows={ICONS.coin} scale={1.5} /> {cost}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
