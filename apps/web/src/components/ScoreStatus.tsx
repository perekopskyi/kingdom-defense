import { useGameStore } from '../stores/gameStore';

/** One line on the result screen telling the player whether their score was recorded. */
export function ScoreStatus() {
  const save = useGameStore((s) => s.scoreSave);
  switch (save.state) {
    case 'saving':
      return <p className="score-status muted">Saving your score…</p>;
    case 'saved':
      return (
        <p className="score-status saved" role="status">
          Score saved: <strong>{save.score}</strong>
        </p>
      );
    case 'signed-out':
      return <p className="score-status muted">Sign in from the main menu to save scores.</p>;
    case 'error':
      return (
        <p className="score-status form-error" role="alert">
          Score not saved: {save.message}
        </p>
      );
    default:
      return null;
  }
}
