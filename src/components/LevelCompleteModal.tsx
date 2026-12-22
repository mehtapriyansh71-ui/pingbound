import { ArrowRight, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { ABILITY_META, type LevelResult } from '../types/game';

interface Props {
  result: LevelResult;
  onContinue: () => void;
  onReplay: () => void;
  onMainMenu: () => void;
}

export function LevelCompleteModal({ result, onContinue, onReplay, onMainMenu }: Props) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-labelledby="victory-title">
      <div className="modal-card" style={{ textAlign: 'center' }}>
        <div
          style={{
            width: 60,
            height: 60,
            borderRadius: 18,
            background: 'var(--accent)',
            color: '#1b2230',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
          }}
        >
          <Trophy size={32} />
        </div>
        <div className="badge badge-success" style={{ marginBottom: 6 }}>
          {result.campaignFinished ? 'Campaign Complete!' : `Level ${result.levelNumber} Cleared`}
        </div>
        <h2 id="victory-title" className="modal-title">
          {result.levelTitle}
        </h2>
        <p className="modal-subtitle">
          Defeated <strong>{result.bossDefeated}</strong>
        </p>

        <div className="stats-grid">
          <div className="stat-tile">
            <div className="stat-value">{result.score}</div>
            <div className="stat-label">Score</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{result.completionTimeSec}s</div>
            <div className="stat-label">Time</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{result.enemiesDefeated}</div>
            <div className="stat-label">Defeated</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">
              {result.collectiblesGathered}/{result.collectiblesRequired}
            </div>
            <div className="stat-label">Items</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{result.maxCombo}x</div>
            <div className="stat-label">Max Combo</div>
          </div>
          <div className="stat-tile">
            <div className="stat-value">{result.focusSparks}</div>
            <div className="stat-label">Sparks</div>
          </div>
        </div>

        {result.newlyUnlockedAbility && (
          <div className="badge badge-primary" style={{ marginBottom: 12, padding: '8px 14px', fontSize: '0.8rem' }}>
            Unlocked: {ABILITY_META[result.newlyUnlockedAbility].name} (
            {ABILITY_META[result.newlyUnlockedAbility].keyBind})
          </div>
        )}

        {result.insightText && (
          <div className="insight-box" style={{ textAlign: 'left' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: '0.78rem' }}>
                <Sparkles size={13} />
                Run Recap
              </span>
              <span className={`badge ${result.insightSource === 'gemini' ? 'badge-success' : 'badge-secondary'}`}>
                {result.insightSource === 'gemini' ? 'Gemini Live' : 'Local Summary'}
              </span>
            </div>
            {result.insightText}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 10 }}>
          {!result.campaignFinished && (
            <button type="button" className="btn btn-primary btn-lg" onClick={onContinue}>
              Next Mission
              <ArrowRight size={18} />
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onReplay}>
            <RotateCcw size={16} />
            Replay
          </button>
          <button type="button" className="btn btn-ghost" onClick={onMainMenu}>
            <Home size={16} />
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
