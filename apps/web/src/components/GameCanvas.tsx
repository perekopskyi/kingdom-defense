import { useEffect, useRef, type RefObject } from 'react';
import { GameEngine } from '../game/core/GameEngine';
import { browserFrameScheduler } from '../game/core/GameLoop';
import { createGameplay } from '../game/core/createGameplay';
import { PixiRenderer } from '../game/rendering/PixiRenderer';
import { GameController } from '../app/GameController';
import { SoundManager } from '../game/audio/SoundManager';
import { WebAudioOutput } from '../game/audio/WebAudioOutput';
import { SessionReporter } from '../app/SessionReporter';
import { api } from '../api';
import { readDevScenario } from '../app/devScenario';
import { installDevHooks } from '../app/devHooks';

interface Props {
  controllerRef: RefObject<GameController | null>;
}

/** Hosts the PixiJS canvas and owns the engine lifecycle. */
export function GameCanvas({ controllerRef }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let engine: GameEngine | null = null;
    let controller: GameController | null = null;
    let reporter: SessionReporter | null = null;
    let removeDevHooks = () => {};
    const scenario = readDevScenario();
    const gameplay = createGameplay(scenario.gameplay);
    const audio = new WebAudioOutput();

    void PixiRenderer.create(host, gameplay).then((renderer) => {
      if (cancelled) {
        renderer.destroy();
        return;
      }
      engine = new GameEngine({
        scheduler: browserFrameScheduler,
        renderer,
        gameplay,
        ...(scenario.nextWaveDelay !== null && { nextWaveDelay: scenario.nextWaveDelay }),
      });
      controller = new GameController(engine, renderer, new SoundManager(audio));
      reporter = new SessionReporter(engine, api);
      if (scenario.speed) controller.setSpeed(scenario.speed);
      removeDevHooks = installDevHooks(engine, renderer);
      engine.start();
      controllerRef.current = controller;
    });

    return () => {
      cancelled = true;
      removeDevHooks();
      reporter?.destroy();
      controller?.destroy();
      engine?.destroy();
      audio.dispose();
      controllerRef.current = null;
    };
  }, [controllerRef]);

  return <div ref={hostRef} className="game-canvas" data-testid="game-canvas" />;
}
