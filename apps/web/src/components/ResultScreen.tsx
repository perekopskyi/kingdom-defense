import { useGameStore } from '../stores/gameStore';

interface Props {
  title: string;
  message: string;
  tone: 'victory' | 'defeat';
  onPlayAgain: () => void;
  onMenu: () => void;
}

/** Shared layout for the victory and defeat screens. */
export function ResultScreen({ title, message, tone, onPlayAgain, onMenu }: Props) {
  const wave = useGameStore((s) => s.wave);
  const total = useGameStore((s) => s.totalWaves);
  const health = useGameStore((s) => s.baseHealth);
  const max = useGameStore((s) => s.maxBaseHealth);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="result-title">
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
        <div className="menu-actions">
          <button type="button" className="primary" onClick={onPlayAgain}>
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
