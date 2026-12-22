import { X } from 'lucide-react';

interface Props {
  onClose: () => void;
}

const ITEMS = [
  { key: 'W A S D / Arrows', desc: 'Move (8-direction)' },
  { key: 'Click or J', desc: 'Focus Bolt attack' },
  { key: 'Shift', desc: 'Quick Dash (dodge)' },
  { key: 'Space', desc: 'Focus Pulse burst' },
  { key: 'Q', desc: 'Equipped Special' },
  { key: 'E', desc: 'Submit / Interact' },
  { key: 'Esc', desc: 'Pause / Resume' },
];

export function ControlsModal({ onClose }: Props) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-labelledby="controls-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 id="controls-title" className="modal-title">
              Controls Guide
            </h2>
            <p className="modal-subtitle">
              Aim with your mouse or fire straight ahead with J. Move continuously while firing!
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close controls">
            <X size={18} />
          </button>
        </div>

        <div className="controls-grid">
          {ITEMS.map((item) => (
            <div key={item.key} className="control-item">
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{item.desc}</span>
              <span className="kbd">{item.key}</span>
            </div>
          ))}
        </div>

        <div className="insight-box" style={{ marginTop: 18 }}>
          <strong>Campus Routes Tip:</strong> Main Avenue is shortest with higher enemy pressure and
          speed boosts. Library Lane is narrower with turns. Hostel Road is longer, safer, and packed
          with extra health &amp; shield pickups.
        </div>

        <div style={{ textAlign: 'right' }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
