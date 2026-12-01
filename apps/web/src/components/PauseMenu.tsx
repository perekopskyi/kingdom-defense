import { useRef } from 'react';
import gsap from 'gsap';
import { useGsap } from './useGsap';

interface Props {
  onResume: () => void;
  onQuit: () => void;
}

export function PauseMenu({ onResume, onQuit }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  useGsap(rootRef, () => {
    gsap.from(rootRef.current, { autoAlpha: 0, duration: 0.15 });
    gsap.from('.panel', { scale: 0.9, duration: 0.2, ease: 'back.out(2)' });
  });

  return (
    <div
      ref={rootRef}
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="panel">
        <h1 id="pause-title">Paused</h1>
        <div className="menu-actions">
          <button type="button" className="primary" onClick={onResume} autoFocus>
            Resume
          </button>
          <button type="button" onClick={onQuit}>
            Quit to menu
          </button>
        </div>
      </div>
    </div>
  );
}
