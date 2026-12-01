import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGameStore } from '../stores/gameStore';
import { PixelIcon } from './PixelIcon';
import { ICONS } from '../game/art/sprites/icons';

export function HealthBar() {
  const health = useGameStore((s) => s.baseHealth);
  const max = useGameStore((s) => s.maxBaseHealth);
  const ratio = max > 0 ? health / max : 0;
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(health);

  useEffect(() => {
    const lost = health < previous.current;
    previous.current = health;
    if (!lost || !ref.current) return;
    const tween = gsap.fromTo(
      ref.current,
      { x: -6 },
      { x: 0, duration: 0.4, ease: 'elastic.out(1.2, 0.3)', overwrite: true },
    );
    return () => {
      tween.kill();
    };
  }, [health]);

  return (
    <span ref={ref} className="stat stat-health" title="Base health" data-testid="base-health">
      <PixelIcon rows={ICONS.heart} />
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
