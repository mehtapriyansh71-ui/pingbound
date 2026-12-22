import { useEffect, useRef } from 'react';
import {
  CheckCircle2,
  Gamepad2,
  Info,
  Lock,
  Moon,
  Play,
  Settings,
  Sun,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CAMPAIGN_LEVELS } from '../data/campaign';
import { drawCharacterFrame } from '../game/art/CharacterDraw';
import {
  CHARACTER_META,
  type CharacterId,
  type EnvironmentPref,
  type SaveData,
  type UiTheme,
} from '../types/game';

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

function TitleHeroShowcase({ selected }: { selected: CharacterId }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();
    const off = document.createElement('canvas');
    off.width = 280;
    off.height = 280;
    const octx = off.getContext('2d');
    if (!octx) return;

    const drawPair = (now: number) => {
      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle warm spotlight pedestal beneath the duo
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.84, 24, w * 0.5, h * 0.84, 210);
      grad.addColorStop(0, 'rgba(244, 185, 66, 0.34)');
      grad.addColorStop(0.55, 'rgba(46, 196, 182, 0.16)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.84, 210, 48, 0, 0, Math.PI * 2);
      ctx.fill();

      const drawOne = (id: CharacterId, ox: number, oy: number, sc: number, active: boolean) => {
        const facingAngle = Math.PI * 0.5 + (id === 'boy' ? 0.28 : -0.28) + Math.sin(t * 0.8) * 0.16;
        drawCharacterFrame(
          octx,
          280,
          280,
          {
            character: id,
            animState: active ? (t % 6 > 4.4 ? 'victory' : 'idle_alt') : 'idle',
            facingAngle,
            time: t + (id === 'girl' ? 0.7 : 0),
            animProgress: (t % 1.4) / 1.4,
            speedRatio: 0,
            shieldActive: false,
            flowActive: active,
            speedBoostActive: false,
            hitFlash: false,
          },
          sc
        );
        ctx.save();
        if (!active) ctx.globalAlpha = 0.82;
        ctx.drawImage(off, ox - 140, oy - 241);
        ctx.restore();
      };

      const order: CharacterId[] = selected === 'boy' ? ['girl', 'boy'] : ['boy', 'girl'];
      for (const id of order) {
        const active = id === selected;
        const x = id === 'boy' ? (active ? w * 0.40 : w * 0.28) : active ? w * 0.60 : w * 0.72;
        const y = active ? h * 0.86 : h * 0.80;
        const sc = active ? 2.18 : 1.78;
        drawOne(id, x, y, sc, active);
      }

      raf = requestAnimationFrame(drawPair);
    };

    raf = requestAnimationFrame(drawPair);
    return () => cancelAnimationFrame(raf);
  }, [selected]);

  return (
    <canvas
      ref={canvasRef}
      width={460}
      height={380}
      className="title-hero-canvas"
      aria-label="Animated preview of Aarav and Diya"
    />
  );
}

export function MainMenu({
  save,
  selectedLevel,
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
    <div className="title-screen">
      {/* Subtle directional gradient scrim so campus stays wide open on the right */}
      <div className="title-scrim" aria-hidden="true" />

      {/* Top Perimeter Utility Bar */}
      <header className="title-topbar">
        <div className="title-edition-pill">5-LEVEL CAMPUS EDITION</div>

        <div className="title-utility-row">
          <button
            type="button"
            className="title-chip-btn"
            onClick={onCycleEnv}
            title="Switch campus time of day"
          >
            {envPref === 'night' ? <Moon size={14} /> : <Sun size={14} />}
            <span>Campus: {envPref.toUpperCase()}</span>
          </button>
          <button
            type="button"
            className="title-icon-btn"
            onClick={onToggleTheme}
            aria-label={`Switch to ${uiTheme === 'light' ? 'dark' : 'light'} interface theme`}
            title={`UI Theme: ${uiTheme}`}
          >
            {uiTheme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          <button
            type="button"
            className="title-icon-btn"
            onClick={onToggleMute}
            aria-label={save.audio.muted ? 'Unmute audio' : 'Mute audio'}
          >
            {save.audio.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </div>
      </header>

      {/* Open Asymmetric Hero Stage: Left Lockup + Right Animated Protagonists */}
      <main className="title-stage">
        <section className="title-left">
          <div className="title-kicker">THE BATTLE FOR YOUR FOCUS</div>
          <h1 className="title-wordmark">
            PING<span>BOUND</span>
          </h1>
          <p className="title-tagline">
            Outrun endless reels. Slash incoming pings. Survive the group chat trying to cancel
            your semester.
          </p>

          <div className="title-primary-actions">
            <button
              type="button"
              className="title-play-btn"
              onClick={() => onPlay(selectedLevel)}
            >
              <Play size={22} fill="currentColor" />
              <span>{hasContinue ? `PLAY LEVEL ${selectedLevel}` : 'PLAY NOW'}</span>
            </button>

            {hasContinue &&
              save.highestUnlockedLevel > 1 &&
              selectedLevel !== save.highestUnlockedLevel && (
                <button
                  type="button"
                  className="title-continue-btn"
                  onClick={() => onPlay(save.highestUnlockedLevel)}
                >
                  Continue L{save.highestUnlockedLevel}
                </button>
              )}
          </div>

          <nav className="title-nav-list" aria-label="Main menu options">
            <button type="button" className="title-nav-btn" onClick={onOpenCharacters}>
              <User size={16} />
              <span>
                Character <strong>{charMeta.name}</strong>
              </span>
            </button>
            <button type="button" className="title-nav-btn" onClick={onOpenControls}>
              <Gamepad2 size={16} />
              <span>Controls</span>
            </button>
            <button type="button" className="title-nav-btn" onClick={onOpenSettings}>
              <Settings size={16} />
              <span>Settings</span>
            </button>
            <button type="button" className="title-nav-btn" onClick={onOpenCredits}>
              <Info size={16} />
              <span>About</span>
            </button>
          </nav>
        </section>

        <section
          className="title-right"
          onClick={onOpenCharacters}
          title="Click to switch between Aarav & Diya"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onOpenCharacters();
          }}
        >
          <TitleHeroShowcase selected={save.selectedCharacter} />
          <div className="title-hero-tag">
            <span>{charMeta.name}</span>
            <span className="dot">•</span>
            <span>{charMeta.title}</span>
          </div>
        </section>
      </main>

      {/* Bottom Campaign Mission Dock */}
      <footer className="title-bottom">
        <div className="title-missions-bar" aria-label="Campaign missions">
          <div className="title-missions-meta">
            <span className="title-missions-label">MISSIONS</span>
            <span className="mono title-missions-count">
              {save.completedLevels.length}/{CAMPAIGN_LEVELS.length}
            </span>
          </div>
          <div className="title-missions-grid">
            {CAMPAIGN_LEVELS.map((lvl) => {
              const unlocked = true;
              const completed = save.completedLevels.includes(lvl.levelNumber);
              const isSel = selectedLevel === lvl.levelNumber;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  disabled={!unlocked}
                  className={`title-mission-chip ${isSel ? 'selected' : ''} ${completed ? 'completed' : ''}`}
                  onClick={() => onSelectLevel(lvl.levelNumber)}
                >
                  <span className="title-mission-num mono">
                    L{lvl.levelNumber}
                    {completed && <CheckCircle2 size={12} />}
                  </span>
                  <span className="title-mission-title">{lvl.title}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="title-controls-hint">
          WASD move • J / Click attack • Shift dash • Space pulse • Q special • Esc pause
        </div>
      </footer>
    </div>
  );
}
