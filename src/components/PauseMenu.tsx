import { Gamepad2, Home, Play, RotateCcw, Settings } from 'lucide-react';

interface Props {
  levelTitle: string;
  onResume: () => void;
  onRestart: () => void;
  onControls: () => void;
  onSettings: () => void;
  onMainMenu: () => void;
}

export function PauseMenu({ levelTitle, onResume, onRestart, onControls, onSettings, onMainMenu }: Props) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <div className="modal-card" style={{ maxWidth: 420, textAlign: 'center' }}>
        <div className="badge badge-secondary" style={{ marginBottom: 6 }}>
          Game Paused
        </div>
        <h2 id="pause-title" className="modal-title">
          {levelTitle}
        </h2>
        <p className="modal-subtitle" style={{ marginBottom: 22 }}>
          All distractions are frozen. Take a breath.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button type="button" className="btn btn-primary btn-lg" onClick={onResume}>
            <Play size={18} />
            Resume
          </button>
          <button type="button" className="btn btn-ghost" onClick={onRestart}>
            <RotateCcw size={16} />
            Restart Level
          </button>
          <button type="button" className="btn btn-ghost" onClick={onControls}>
            <Gamepad2 size={16} />
            Controls
          </button>
          <button type="button" className="btn btn-ghost" onClick={onSettings}>
            <Settings size={16} />
            Settings
          </button>
          <button type="button" className="btn btn-ghost" onClick={onMainMenu}>
            <Home size={16} />
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
