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
import { useGameStore } from '../stores/gameStore';
import type { GameController } from './GameController';

export function App() {
  const controllerRef = useRef<GameController | null>(null);
  const gameState = useGameStore((s) => s.gameState);
  const game = () => controllerRef.current;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest('button, input')) {
        if (event.code === 'Space' || event.code === 'Enter') return;
      }
      if (controllerRef.current?.handleKey(event.code)) event.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const inGame = gameState !== GameState.Menu;
  const playAgain = () => game()?.startGame();
  const toMenu = () => game()?.quitToMenu();

  return (
    <main className={inGame ? 'app in-game' : 'app'}>
      {inGame && (
        <GameHUD
          onStartWave={() => game()?.startWave()}
          onTogglePause={() => game()?.togglePause()}
        />
      )}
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
      </div>
      {inGame && <TowerSelectionPanel onSelect={(type) => game()?.selectBuildType(type)} />}
      {gameState === GameState.Menu && <MainMenu onStart={() => game()?.startGame()} />}
      {gameState === GameState.Paused && (
        <PauseMenu onResume={() => game()?.togglePause()} onQuit={toMenu} />
      )}
      {gameState === GameState.Victory && <VictoryScreen onPlayAgain={playAgain} onMenu={toMenu} />}
      {gameState === GameState.Defeat && <DefeatScreen onPlayAgain={playAgain} onMenu={toMenu} />}
    </main>
  );
}
