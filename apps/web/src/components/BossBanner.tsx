import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGameStore } from '../stores/gameStore';

/** Dramatic warning when a boss spawns. Always mounted; animated in and out by GSAP. */
export function BossBanner() {
  const alert = useGameStore((s) => s.bossAlert);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (alert === 0) {
      gsap.set(el, { autoAlpha: 0 });
      return;
    }
    const tl = gsap
      .timeline()
      .fromTo(
        el,
        { autoAlpha: 0, scale: 2.2, letterSpacing: '0.5em' },
        { autoAlpha: 1, scale: 1, letterSpacing: '0.08em', duration: 0.6, ease: 'power4.out' },
      )
      .to(el, { x: 4, duration: 0.05, repeat: 7, yoyo: true, ease: 'none' })
      .to(el, { autoAlpha: 0, y: -20, duration: 0.5, ease: 'power2.in' }, '+=1.6');
    return () => {
      tl.kill();
      gsap.set(el, { autoAlpha: 0, x: 0, y: 0 });
    };
  }, [alert]);

  return (
    <div ref={ref} className="boss-banner" role="status" aria-live="assertive">
      {alert > 0 && 'The Warlord approaches!'}
    </div>
  );
}
