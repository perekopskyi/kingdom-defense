interface Props {
  onResume: () => void;
  onQuit: () => void;
}

export function PauseMenu({ onResume, onQuit }: Props) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <div className="panel">
        <h1 id="pause-title">Paused</h1>
        <div className="menu-actions">
          <button type="button" className="primary" onClick={onResume}>
            Resume
          </button>
          <button type="button" onClick={onQuit}>
            Quit to menu
          </button>
        </div>
      </div>
    </div>
  );
}
