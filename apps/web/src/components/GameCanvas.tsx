import { useEffect, useRef, type RefObject } from 'react';
import { GameEngine } from '../game/core/GameEngine';
import { browserFrameScheduler } from '../game/core/GameLoop';
import { createGameplay } from '../game/core/createGameplay';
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
    const cleanups: (() => void)[] = [];
    const gameplay = createGameplay();

    void PixiRenderer.create(host, gameplay).then((renderer) => {
      if (cancelled) {
        renderer.destroy();
        return;
      }
      const game = new GameEngine({ scheduler: browserFrameScheduler, renderer, gameplay });
      engine = game;
      renderer.onCellClick = (cell) => game.placeTower('archer', cell);

      // Bridge: only coarse, infrequent values go to the UI store.
      const store = useGameStore.getState();
      const { world } = gameplay;
      store.setGameState(game.state);
      store.setBaseHealth(world.baseHealth, world.maxBaseHealth);
      cleanups.push(
        game.onStateChange((next) => store.setGameState(next)),
        world.events.on('enemyReachedBase', ({ baseHealth }) =>
          store.setBaseHealth(baseHealth, world.maxBaseHealth),
        ),
      );

      game.start();
      engineRef.current = game;
    });

    return () => {
      cancelled = true;
      for (const cleanup of cleanups) cleanup();
      engine?.destroy();
      engineRef.current = null;
    };
  }, [engineRef]);

  return <div ref={hostRef} className="game-canvas" data-testid="game-canvas" />;
}
