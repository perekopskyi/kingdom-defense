import { useRef, useState } from 'react';
import gsap from 'gsap';
import { useGsap } from './useGsap';
import { useAuthStore } from '../stores/authStore';
import { logout } from '../app/auth';
import { AuthDialog } from './AuthDialog';
import { LeaderboardDialog } from './LeaderboardDialog';

interface Props {
  onStart: () => void;
}

export function MainMenu({ onStart }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [dialog, setDialog] = useState<'auth' | 'leaderboard' | null>(null);
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);

  useGsap(rootRef, () => {
    gsap
      .timeline()
      .from('.panel', { autoAlpha: 0, y: 24, duration: 0.4, ease: 'power2.out' })
      .from('h1', { autoAlpha: 0, scale: 0.8, duration: 0.35, ease: 'back.out(2)' }, '-=0.15')
      .from(
        '.menu-copy, .menu-actions, .account',
        { autoAlpha: 0, y: 8, stagger: 0.08, duration: 0.25 },
        '-=0.1',
      );
  });

  return (
    <div ref={rootRef} className="overlay menu">
      <div className="panel">
        <h1>Kingdom Defense</h1>
        <p className="menu-copy">Hold the road for ten waves. Build, upgrade, survive.</p>
        <div className="menu-actions">
          <button type="button" className="primary" onClick={onStart}>
            Start game
          </button>
          <button type="button" onClick={() => setDialog('leaderboard')}>
            Leaderboard
          </button>
        </div>
        <p className="account" aria-live="polite">
          {status === 'signed-in' && user && (
            <>
              Signed in as <strong>{user.username}</strong> ·{' '}
              <button type="button" className="link" onClick={logout}>
                Sign out
              </button>
            </>
          )}
          {status === 'signed-out' && (
            <>
              <button type="button" className="link" onClick={() => setDialog('auth')}>
                Sign in
              </button>{' '}
              to save your scores
            </>
          )}
          {status === 'unknown' && 'Checking your account…'}
        </p>
      </div>
      {dialog === 'auth' && <AuthDialog onClose={() => setDialog(null)} />}
      {dialog === 'leaderboard' && <LeaderboardDialog onClose={() => setDialog(null)} />}
    </div>
  );
}
