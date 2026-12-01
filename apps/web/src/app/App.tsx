import { useEffect, useRef } from 'react';
import { GameState } from '@kd/shared';
import { GameCanvas } from '../components/GameCanvas';
import { MainMenu } from '../components/MainMenu';
import { GameHUD } from '../components/GameHUD';
import { TowerSelectionPanel } from '../components/TowerSelectionPanel';
import { TowerUpgradePanel } from '../components/TowerUpgradePanel';
import { PauseMenu } from '../components/PauseMenu';
import { VictoryScreen } from '../components/VictoryScreen';
import { DefeatScreen } from '../components/DefeatScreen';
import { WaveBanner } from '../components/WaveBanner';
import { BossBanner } from '../components/BossBanner';
import { useGameStore } from '../stores/gameStore';
import type { GameController } from './GameController';
import { restoreSession } from './auth';

export function App() {
  const controllerRef = useRef<GameController | null>(null);
  const gameState = useGameStore((s) => s.gameState);
  const game = () => controllerRef.current;

  useEffect(() => {
    void restoreSession();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement) {
        // Typing in a form or a dialog must not trigger game shortcuts.
        if (event.target.closest('input, textarea, select, dialog')) return;
        if (event.target.closest('button') && (event.code === 'Space' || event.code === 'Enter')) {
          return;
        }
      }
      if (controllerRef.current?.handleKey(event.code)) event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const inGame = gameState !== GameState.Menu;
  const playAgain = () => game()?.startGame();
  const toMenu = () => game()?.quitToMenu();

  // The HUD and tower bar stay mounted in the menu (hidden and inert), so the canvas keeps
  // the same size and the map does not jump when a game starts.
  return (
    <main className="app">
      <div className={inGame ? 'chrome' : 'chrome hidden'} inert={!inGame}>
        <GameHUD
          onStartWave={() => game()?.startWave()}
          onTogglePause={() => game()?.togglePause()}
          onCycleSpeed={() => game()?.cycleSpeed()}
        />
      </div>
      <div className="stage">
        <GameCanvas controllerRef={controllerRef} />
        {inGame && (
          <>
            <WaveBanner />
            <TowerUpgradePanel
              onUpgrade={() => game()?.upgradeSelected()}
              onSell={() => game()?.sellSelected()}
              onClose={() => game()?.selectTower(null)}
            />
          </>
        )}
        <BossBanner />
      </div>
      <div className={inGame ? 'chrome' : 'chrome hidden'} inert={!inGame}>
        <TowerSelectionPanel onSelect={(type) => game()?.selectBuildType(type)} />
      </div>
      {gameState === GameState.Menu && <MainMenu onStart={() => game()?.startGame()} />}
      {gameState === GameState.Paused && (
        <PauseMenu onResume={() => game()?.togglePause()} onQuit={toMenu} />
      )}
      {gameState === GameState.Victory && <VictoryScreen onPlayAgain={playAgain} onMenu={toMenu} />}
      {gameState === GameState.Defeat && <DefeatScreen onPlayAgain={playAgain} onMenu={toMenu} />}
    </main>
  );
}
