import { useRef } from 'react';
import gsap from 'gsap';
import { GameState } from '@kd/shared';
import { useGameStore } from '../stores/gameStore';
import { useGsap } from './useGsap';

function Banner({ text, subtle }: { text: string; subtle?: boolean }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useGsap(ref, () => {
    gsap.from(ref.current, { autoAlpha: 0, y: -16, duration: 0.35, ease: 'back.out(2)' });
  });
  return (
    <p ref={ref} className={subtle ? 'banner subtle' : 'banner'} role="status">
      {text}
    </p>
  );
}

/** Short status line in the middle of the screen between waves. */
export function WaveBanner() {
  const gameState = useGameStore((s) => s.gameState);
  const wave = useGameStore((s) => s.wave);
  const bonus = useGameStore((s) => s.lastWaveBonus);
  const buildType = useGameStore((s) => s.buildType);

  if (gameState === GameState.WaveCompleted) {
    const text = `Wave ${wave} cleared! +${bonus} gold`;
    return <Banner key={text} text={text} />;
  }
  if (gameState === GameState.Preparing && wave === 0 && !buildType) {
    return <Banner text="Pick a tower below (keys 1–4) and click a grass cell to build" subtle />;
  }
  return null;
}
