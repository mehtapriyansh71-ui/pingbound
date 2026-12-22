import { Home, RotateCcw } from 'lucide-react';
import type { DefeatReport } from '../types/game';
import { SenderBadge } from './SenderBadge';

interface Props {
  report: DefeatReport;
  onRetry: () => void;
  onMainMenu: () => void;
}

/**
 * Exact Defeat Attribution Screen.
 * Shows the ACTUAL lethal attacker/hazard and its exact associated incoming message
 * captured by CombatTracker — never fabricates or substitutes an unrelated notification.
 */
export function DefeatModal({ report, onRetry, onMainMenu }: Props) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-labelledby="defeat-title">
      <div className="modal-card" style={{ textAlign: 'center' }}>
        <div className="badge badge-danger" style={{ marginBottom: 6 }}>
          Focus Lost • Level {report.levelNumber}
        </div>
        <h2 id="defeat-title" className="modal-title" style={{ color: 'var(--danger)' }}>
          DEFEATED BY {report.enemyName.toUpperCase()}
        </h2>

        <div className="defeat-blame-box">
          <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--danger)' }}>
            {report.isHazard ? 'Final Hazard Source' : report.isBoss ? 'Lethal Boss Encounter' : 'Lethal Incoming Message'}
          </div>

          {report.messageText ? (
            <>
              <div className="defeat-sender-row">
                <SenderBadge
                  icon={report.senderIcon || 'bell'}
                  color={report.senderColor || '#C93A46'}
                  size={38}
                />
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem' }}>
                    {report.senderName || report.enemyName}
                  </div>
                  {report.groupName && (
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--secondary)' }}>
                      {report.groupName}
                    </div>
                  )}
                </div>
              </div>
              <div className="defeat-quote">“{report.messageText}”</div>
            </>
          ) : (
            <div className="defeat-quote">{report.enemyName}</div>
          )}
        </div>

        <div className="stats-grid">
          <div className="stat-tile">
            <div className="stat-value">
              {report.waveReached}/{report.totalWaves}
            </div>
            <div className="stat-label">Wave</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{report.enemiesDefeated}</div>
            <div className="stat-label">Defeated</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">
              {report.collectiblesGathered}/{report.collectiblesRequired}
            </div>
            <div className="stat-label">Progress</div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button type="button" className="btn btn-primary btn-lg" onClick={onRetry}>
            <RotateCcw size={18} />
            Retry Level
          </button>
          <button type="button" className="btn btn-ghost btn-lg" onClick={onMainMenu}>
            <Home size={18} />
            Return to Campus
          </button>
        </div>
      </div>
    </div>
  );
}
