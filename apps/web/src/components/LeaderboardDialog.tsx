import { useEffect, useState } from 'react';
import type { LeaderboardEntry, PlayerStatistics } from '@kd/shared';
import { api } from '../api';
import { useAuthStore } from '../stores/authStore';
import { Modal } from './Modal';

interface Props {
  onClose: () => void;
}

type Load<T> = { state: 'loading' } | { state: 'ready'; data: T } | { state: 'error' };

export function LeaderboardDialog({ onClose }: Props) {
  const user = useAuthStore((s) => s.user);
  const [board, setBoard] = useState<Load<LeaderboardEntry[]>>({ state: 'loading' });
  const [stats, setStats] = useState<PlayerStatistics | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.leaderboard(10).then(
      ({ entries }) => !cancelled && setBoard({ state: 'ready', data: entries }),
      () => !cancelled && setBoard({ state: 'error' }),
    );
    if (user) {
      api.statistics().then(
        (data) => !cancelled && setStats(data),
        () => {},
      );
    }
    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <Modal title="Leaderboard" onClose={onClose}>
      {board.state === 'loading' && <p className="muted">Loading…</p>}
      {board.state === 'error' && <p className="form-error">The leaderboard is unavailable.</p>}
      {board.state === 'ready' && board.data.length === 0 && (
        <p className="muted">No finished games yet. Be the first!</p>
      )}
      {board.state === 'ready' && board.data.length > 0 && (
        <table className="leaderboard">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Player</th>
              <th scope="col">Waves</th>
              <th scope="col">Score</th>
            </tr>
          </thead>
          <tbody>
            {board.data.map((entry) => (
              <tr key={entry.rank} aria-current={entry.username === user?.username || undefined}>
                <td>{entry.rank}</td>
                <td>{entry.username}</td>
                <td>{entry.wavesCompleted}</td>
                <td>{entry.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {stats && (
        <dl className="stats player-stats">
          <dt>Games</dt>
          <dd>{stats.gamesPlayed}</dd>
          <dt>Won / lost</dt>
          <dd>
            {stats.gamesWon} / {stats.gamesLost}
          </dd>
          <dt>Best wave</dt>
          <dd>{stats.highestWave}</dd>
          <dt>Total score</dt>
          <dd>{stats.totalScore}</dd>
        </dl>
      )}
    </Modal>
  );
}
