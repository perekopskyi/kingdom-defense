import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGameStore } from '../stores/gameStore';

export function GoldCounter() {
  const gold = useGameStore((s) => s.gold);
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(gold);

  useEffect(() => {
    const el = ref.current;
    const gained = gold > previous.current;
    previous.current = gold;
    if (!el) return;
    const tween = gsap.fromTo(
      el,
      { scale: gained ? 1.18 : 0.9 },
      { scale: 1, duration: 0.3, ease: 'back.out(3)', overwrite: true },
    );
    return () => {
      tween.kill();
    };
  }, [gold]);

  return (
    <span ref={ref} className="stat stat-gold" data-testid="gold" title="Gold">
      <span aria-hidden="true">●</span> {gold}
    </span>
  );
}
