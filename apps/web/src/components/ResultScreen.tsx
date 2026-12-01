import { useRef } from 'react';
import gsap from 'gsap';
import { useGameStore } from '../stores/gameStore';
import { useGsap } from './useGsap';
import { ScoreStatus } from './ScoreStatus';

interface Props {
  title: string;
  message: string;
  tone: 'victory' | 'defeat';
  onPlayAgain: () => void;
  onMenu: () => void;
}

/** Shared layout and entrance animation for the victory and defeat screens. */
export function ResultScreen({ title, message, tone, onPlayAgain, onMenu }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const wave = useGameStore((s) => s.wave);
  const total = useGameStore((s) => s.totalWaves);
  const health = useGameStore((s) => s.baseHealth);
  const max = useGameStore((s) => s.maxBaseHealth);

  useGsap(rootRef, () => {
    const tl = gsap.timeline();
    tl.from(rootRef.current, { autoAlpha: 0, duration: 0.4 });
    if (tone === 'victory') {
      tl.from('h1', {
        scale: 0.3,
        autoAlpha: 0,
        rotation: -8,
        duration: 0.7,
        ease: 'elastic.out(1, 0.5)',
      });
    } else {
      tl.from('h1', { y: -60, autoAlpha: 0, duration: 0.6, ease: 'bounce.out' });
    }
    tl.from(
      'p, .stats, .menu-actions',
      { autoAlpha: 0, y: 12, stagger: 0.12, duration: 0.3 },
      '-=0.2',
    );
  });

  return (
    <div
      ref={rootRef}
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
    >
      <div className={`panel result result-${tone}`}>
        <h1 id="result-title">{title}</h1>
        <p>{message}</p>
        <dl className="stats">
          <dt>Waves</dt>
          <dd>
            {wave}/{total}
          </dd>
          <dt>Base health</dt>
          <dd>
            {health}/{max}
          </dd>
        </dl>
        <ScoreStatus />
        <div className="menu-actions">
          <button type="button" className="primary" onClick={onPlayAgain} autoFocus>
            Play again
          </button>
          <button type="button" onClick={onMenu}>
            Main menu
          </button>
        </div>
      </div>
    </div>
  );
}
