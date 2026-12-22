import { Moon, RotateCcw, Sun, Volume2, VolumeX, X } from 'lucide-react';
import type { AudioSettings, EnvironmentPref, UiTheme } from '../types/game';

interface Props {
  uiTheme: UiTheme;
  envPref: EnvironmentPref;
  audio: AudioSettings;
  reducedMotion: boolean;
  onChangeUiTheme: (t: UiTheme) => void;
  onChangeEnvPref: (e: EnvironmentPref) => void;
  onChangeAudio: (a: AudioSettings) => void;
  onChangeReducedMotion: (v: boolean) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  uiTheme,
  envPref,
  audio,
  reducedMotion,
  onChangeUiTheme,
  onChangeEnvPref,
  onChangeAudio,
  onChangeReducedMotion,
  onResetProgress,
  onClose,
}: Props) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 id="settings-title" className="modal-title">
              Settings
            </h2>
            <p className="modal-subtitle">
              UI Theme and Campus Day/Night lighting are completely independent.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <div className="setting-section">
          <div className="setting-row">
            <div>
              <div className="setting-label">Interface Theme</div>
              <div className="setting-hint">Colors menus, HUD panels, and popups.</div>
            </div>
            <div className="segmented" role="group" aria-label="Interface theme">
              <button
                type="button"
                className={uiTheme === 'light' ? 'active' : ''}
                onClick={() => onChangeUiTheme('light')}
              >
                <Sun size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                Light
              </button>
              <button
                type="button"
                className={uiTheme === 'dark' ? 'active' : ''}
                onClick={() => onChangeUiTheme('dark')}
              >
                <Moon size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                Dark
              </button>
            </div>
          </div>

          <div className="setting-row" style={{ marginBottom: 0 }}>
            <div>
              <div className="setting-label">Campus Environment</div>
              <div className="setting-hint">Lighting across the university map.</div>
            </div>
            <div className="segmented" role="group" aria-label="Campus time of day">
              {(['auto', 'day', 'night'] as EnvironmentPref[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={envPref === opt ? 'active' : ''}
                  onClick={() => onChangeEnvPref(opt)}
                >
                  {opt.charAt(0).toUpperCase() + opt.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="setting-section">
          <div className="setting-row">
            <div className="setting-label">Audio</div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onChangeAudio({ ...audio, muted: !audio.muted })}
            >
              {audio.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              {audio.muted ? 'Muted' : 'Sound On'}
            </button>
          </div>
          <label className="slider-row">
            <span>Master</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.masterVolume}
              onChange={(e) => onChangeAudio({ ...audio, masterVolume: Number(e.target.value) })}
            />
            <span className="mono">{Math.round(audio.masterVolume * 100)}%</span>
          </label>
          <label className="slider-row">
            <span>Music</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.musicVolume}
              onChange={(e) => onChangeAudio({ ...audio, musicVolume: Number(e.target.value) })}
            />
            <span className="mono">{Math.round(audio.musicVolume * 100)}%</span>
          </label>
          <label className="slider-row">
            <span>SFX</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.sfxVolume}
              onChange={(e) => onChangeAudio({ ...audio, sfxVolume: Number(e.target.value) })}
            />
            <span className="mono">{Math.round(audio.sfxVolume * 100)}%</span>
          </label>
        </div>

        <div className="setting-section">
          <div className="setting-row" style={{ marginBottom: 0 }}>
            <div>
              <div className="setting-label">Reduced Motion</div>
              <div className="setting-hint">Softens screen shake, ambient sway, and UI transitions.</div>
            </div>
            <button
              type="button"
              className={`btn btn-sm ${reducedMotion ? 'btn-secondary' : 'btn-ghost'}`}
              onClick={() => onChangeReducedMotion(!reducedMotion)}
              aria-pressed={reducedMotion}
            >
              {reducedMotion ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, gap: 12 }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--danger)' }}
            onClick={() => {
              if (window.confirm('Reset all local campaign progress, unlocked levels, and upgrades?')) {
                onResetProgress();
              }
            }}
          >
            <RotateCcw size={14} />
            Reset Progress
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
