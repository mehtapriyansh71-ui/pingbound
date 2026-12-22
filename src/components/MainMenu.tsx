import {
  CheckCircle2,
  Gamepad2,
  Info,
  Moon,
  Play,
  Settings,
  Sparkles,
  Sun,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CAMPAIGN_LEVELS } from '../data/campaign';
import { CHARACTER_META, type EnvironmentPref, type SaveData, type UiTheme } from '../types/game';

interface Props {
  save: SaveData;
  selectedLevel: number;
  geminiConfigured: boolean;
  onSelectLevel: (level: number) => void;
  onPlay: (level: number) => void;
  onOpenCharacters: () => void;
  onOpenSettings: () => void;
  onOpenControls: () => void;
  onOpenCredits: () => void;
  onToggleTheme: () => void;
  onCycleEnv: () => void;
  onToggleMute: () => void;
  uiTheme: UiTheme;
  envPref: EnvironmentPref;
}

export function MainMenu({
  save,
  selectedLevel,
  geminiConfigured,
  onSelectLevel,
  onPlay,
  onOpenCharacters,
  onOpenSettings,
  onOpenControls,
  onOpenCredits,
  onToggleTheme,
  onCycleEnv,
  onToggleMute,
  uiTheme,
  envPref,
}: Props) {
  const charMeta = CHARACTER_META[save.selectedCharacter];
  const hasContinue = save.hasStartedCampaign || save.completedLevels.length > 0;

  return (
    <div className="menu-shell">
      <div className="menu-topbar">
        <div className="badge badge-secondary" style={{ background: 'var(--bg-hud)', border: '1.5px solid var(--border-strong)' }}>
          <Sparkles size={13} />
          {geminiConfigured ? 'Gemini Director Ready' : 'Local Campaign Ready'}
        </div>

        <div className="menu-quick-controls">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onCycleEnv}
            title="Switch campus time of day"
          >
            {envPref === 'night' ? <Moon size={15} /> : <Sun size={15} />}
            Campus: {envPref.toUpperCase()}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${uiTheme === 'light' ? 'dark' : 'light'} interface theme`}
            title={`UI Theme: ${uiTheme}`}
          >
            {uiTheme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleMute}
            aria-label={save.audio.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {save.audio.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </div>

      <main className="menu-hero">
        <div className="brand-eyebrow">Campus Action-Adventure</div>
        <h1 className="brand-logo">
          PING<span>BOUND</span>
        </h1>
        <p className="brand-subtitle">
          The Battle for Your Focus. Dodge endless reels, silence incoming pings, and survive the
          group chat trying to cancel your semester.
        </p>

        <div className="menu-cta-row">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => onPlay(selectedLevel)}>
            <Play size={20} />
            {hasContinue ? `Play Level ${selectedLevel}` : 'Start Adventure'}
          </button>
          {hasContinue && save.highestUnlockedLevel > 1 && selectedLevel !== save.highestUnlockedLevel && (
            <button
              type="button"
              className="btn btn-secondary btn-lg"
              onClick={() => onPlay(save.highestUnlockedLevel)}
            >
              Continue (L{save.highestUnlockedLevel})
            </button>
          )}
        </div>

        <div className="menu-secondary-row">
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenCharacters}>
            <User size={15} />
            {charMeta.name}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenControls}>
            <Gamepad2 size={15} />
            Controls
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
            <Settings size={15} />
            Settings
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenCredits}>
            <Info size={15} />
            About
          </button>
        </div>

        <section className="menu-levels-strip" aria-label="Campaign levels">
          <div className="menu-levels-header">
            <span>Campaign Missions</span>
            <span className="mono">
              {save.completedLevels.length}/{CAMPAIGN_LEVELS.length} Cleared
            </span>
          </div>
          <div className="level-pills">
            {CAMPAIGN_LEVELS.map((lvl) => {
              const unlocked = lvl.levelNumber <= save.highestUnlockedLevel;
              const completed = save.completedLevels.includes(lvl.levelNumber);
              const isSel = selectedLevel === lvl.levelNumber;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={!unlocked}
                  className={`level-pill ${isSel ? 'selected' : ''} ${completed ? 'completed' : ''}`}
                  onClick={() => onSelectLevel(lvl.levelNumber)}
                >
                  <span className="level-pill-num" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    L{lvl.levelNumber}
                    {completed && <CheckCircle2 size={12} color="var(--success)" />}
                  </span>
                  <span className="level-pill-name">{lvl.title}</span>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="menu-footer">
        WASD / Arrows move • Click or J shoot • Shift dash • Space pulse • Q special • E interact • Esc pause
      </footer>
    </div>
  );
}
