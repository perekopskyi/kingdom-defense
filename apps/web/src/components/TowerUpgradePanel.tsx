import { useRef } from 'react';
import gsap from 'gsap';
import { useGameStore } from '../stores/gameStore';
import { useGsap } from './useGsap';
import { PixelIcon } from './PixelIcon';
import { ICONS } from '../game/art/sprites/icons';

interface Props {
  onUpgrade: () => void;
  onSell: () => void;
  onClose: () => void;
}

export function TowerUpgradePanel({ onUpgrade, onSell, onClose }: Props) {
  const tower = useGameStore((s) => s.selectedTower);
  const gold = useGameStore((s) => s.gold);
  const panelRef = useRef<HTMLElement>(null);
  const id = tower?.id;
  const level = tower?.level;

  useGsap(panelRef, () => {
    gsap.from(panelRef.current, { x: 30, autoAlpha: 0, duration: 0.25, ease: 'power2.out' });
  }, [id]);
  useGsap(panelRef, () => {
    if (level && level > 1) {
      gsap.from('.level', { scale: 1.4, color: '#ffd76a', duration: 0.4, ease: 'back.out(3)' });
    }
  }, [level]);

  if (!tower) return null;
  const maxed = tower.upgradeCost === null;

  return (
    <aside ref={panelRef} className="panel side-panel" aria-label="Selected tower">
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
          {maxed ? (
            'Max level'
          ) : (
            <>
              Upgrade <PixelIcon rows={ICONS.coin} /> {tower.upgradeCost}
            </>
          )}
        </button>
        <button type="button" className="danger" onClick={onSell}>
          Sell <PixelIcon rows={ICONS.coin} /> {tower.sellValue}
        </button>
      </div>
    </aside>
  );
}
