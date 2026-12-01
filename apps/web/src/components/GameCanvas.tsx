import { useEffect, useRef, type RefObject } from 'react';
import { GameEngine } from '../game/core/GameEngine';
import { browserFrameScheduler } from '../game/core/GameLoop';
import { DEFAULT_MAP } from '../game/config/map';
import { PixiRenderer } from '../game/rendering/PixiRenderer';
import { useGameStore } from '../stores/gameStore';

interface Props {
  engineRef: RefObject<GameEngine | null>;
}

/** Hosts the PixiJS canvas and owns the engine lifecycle. */
export function GameCanvas({ engineRef }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let engine: GameEngine | null = null;
    let unsubscribe: (() => void) | null = null;

    void PixiRenderer.create(host, DEFAULT_MAP).then((renderer) => {
      if (cancelled) {
        renderer.destroy();
        return;
      }
      engine = new GameEngine({ scheduler: browserFrameScheduler, renderer });
      const { setGameState } = useGameStore.getState();
      setGameState(engine.state);
      unsubscribe = engine.onStateChange((next) => setGameState(next));
      engine.start();
      engineRef.current = engine;
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
      engine?.destroy();
      engineRef.current = null;
    };
  }, [engineRef]);

  return <div ref={hostRef} className="game-canvas" data-testid="game-canvas" />;
}
