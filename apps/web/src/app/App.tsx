import { useEffect, useRef } from 'react';
import { GameState } from '@kd/shared';
import type { GameEngine } from '../game/core/GameEngine';
import { GameCanvas } from '../components/GameCanvas';
import { MainMenu } from '../components/MainMenu';
import { GameControls } from '../components/GameControls';
import { useGameStore } from '../stores/gameStore';

export function App() {
  const engineRef = useRef<GameEngine | null>(null);
  const gameState = useGameStore((s) => s.gameState);
  const baseHealth = useGameStore((s) => s.baseHealth);
  const maxBaseHealth = useGameStore((s) => s.maxBaseHealth);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code === 'Space' || event.code === 'Escape') engineRef.current?.togglePause();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <main className="app">
      <GameCanvas engineRef={engineRef} />
      {gameState === GameState.Menu ? (
        <MainMenu onStart={() => engineRef.current?.startGame()} />
      ) : (
        <>
          <p className="hint">Click a free grass cell to build an Archer Tower</p>
          <GameControls
            gameState={gameState}
            baseHealth={baseHealth}
            maxBaseHealth={maxBaseHealth}
            onStartWave={() => engineRef.current?.startWave()}
            onTogglePause={() => engineRef.current?.togglePause()}
          />
        </>
      )}
    </main>
  );
}
