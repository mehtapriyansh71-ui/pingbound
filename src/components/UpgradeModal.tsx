import { Shield, Zap, Flame } from 'lucide-react';
import { UPGRADE_OPTIONS, type UpgradeId } from '../types/game';

interface Props {
  onSelect: (id: UpgradeId) => void;
}

function upgradeIcon(id: UpgradeId) {
  if (id === 'reflection_shield') return <Shield size={28} />;
  if (id === 'chain_pulse') return <Zap size={28} />;
  return <Flame size={28} />;
}

export function UpgradeModal({ onSelect }: Props) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
      <div className="modal-card wide">
        <div className="badge badge-accent" style={{ marginBottom: 6 }}>
          Campaign Milestone Upgrade
        </div>
        <h2 id="upgrade-title" className="modal-title">
          Choose Your Permanent Upgrade
        </h2>
        <p className="modal-subtitle">
          Power up before the Final Submission showdown at the Main Quadrangle.
        </p>

        <div className="upgrade-grid">
          {UPGRADE_OPTIONS.map((opt) => (
            <div key={opt.id} className="upgrade-card">
              <div>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: opt.accent,
                    color: '#fffdf8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  {upgradeIcon(opt.id)}
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', margin: '0 0 4px' }}>
                  {opt.name}
                </h3>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: opt.accent, marginBottom: 8 }}>
                  {opt.tagline}
                </div>
                <p style={{ fontSize: '0.88rem', lineHeight: 1.45, color: 'var(--text-secondary)', margin: 0 }}>
                  {opt.effect}
                </p>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => onSelect(opt.id)}>
                Choose {opt.name.split(' ')[0]}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
