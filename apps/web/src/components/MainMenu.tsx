import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

interface Props {
  onStart: () => void;
}

export function MainMenu({ onStart }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // revert() restores the original styles, so a StrictMode re-run starts from a clean state.
    const ctx = gsap.context(() => {
      gsap.from(panelRef.current, { autoAlpha: 0, y: 24, duration: 0.4, ease: 'power2.out' });
    });
    return () => ctx.revert();
  }, []);

  return (
    <div className="overlay">
      <div ref={panelRef} className="panel">
        <h1>Kingdom Defense</h1>
        <button type="button" onClick={onStart}>
          Start game
        </button>
      </div>
    </div>
  );
}
