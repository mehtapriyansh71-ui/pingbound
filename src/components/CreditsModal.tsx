import { Sparkles, X } from 'lucide-react';

interface Props {
  geminiConfigured: boolean;
  onClose: () => void;
}

export function CreditsModal({ geminiConfigured, onClose }: Props) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-labelledby="credits-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 id="credits-title" className="modal-title">
              About PINGBOUND
            </h2>
            <p className="modal-subtitle">The Battle for Your Focus</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close about dialog">
            <X size={18} />
          </button>
        </div>

        <p style={{ lineHeight: 1.55, color: 'var(--text-secondary)', marginTop: 0 }}>
          PINGBOUND is an original indie action-adventure browser game built with Phaser 3, React,
          TypeScript, and Vite. Every character, campus building, enemy creature, boss animation,
          and Web Audio soundtrack is procedurally illustrated and synthesized directly for the game.
        </p>

        <div className="insight-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
            <Sparkles size={15} />
            AI Provider: Google Gemini (Server-Side Only)
          </div>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Status:{' '}
            <strong>
              {geminiConfigured
                ? 'Live Gemini API configured on server'
                : 'No server Gemini API key detected — running local campaign fallback'}
            </strong>
            . Your API key is never exposed in the browser bundle.
          </div>
        </div>

        <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 20 }}>
          All chat senders, messages, and group chats are fictional parody events representing
          everyday campus distractions.
        </p>

        <div style={{ textAlign: 'right' }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
