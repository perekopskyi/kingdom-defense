import { useRef } from 'react';
import gsap from 'gsap';
import { useGsap } from './useGsap';

interface Props {
  onStart: () => void;
}

export function MainMenu({ onStart }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGsap(rootRef, () => {
    gsap
      .timeline()
      .from('.panel', { autoAlpha: 0, y: 24, duration: 0.4, ease: 'power2.out' })
      .from('h1', { autoAlpha: 0, scale: 0.8, duration: 0.35, ease: 'back.out(2)' }, '-=0.15')
      .from('.menu-copy, button', { autoAlpha: 0, y: 8, stagger: 0.08, duration: 0.25 }, '-=0.1');
  });

  return (
    <div ref={rootRef} className="overlay menu">
      <div className="panel">
        <h1>Kingdom Defense</h1>
        <p className="menu-copy">Hold the road for ten waves. Build, upgrade, survive.</p>
        <button type="button" className="primary" onClick={onStart}>
          Start game
        </button>
      </div>
    </div>
  );
}
