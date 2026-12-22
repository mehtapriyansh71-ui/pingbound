import { useEffect, useRef } from 'react';
import {
  Clock,
  Flame,
  Lock,
  Moon,
  Pause,
  Radar,
  Shield,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { BUILDINGS, FOUNTAIN_CENTER, ROADS } from '../data/campusMapData';
import {
  CHARACTER_META,
  type AbilityId,
  type CharacterId,
  type HudSnapshot,
  type MinimapSnapshot,
  type UiTheme,
} from '../types/game';

interface Props {
  hud: HudSnapshot;
  minimap: MinimapSnapshot | null;
  character: CharacterId;
  uiTheme: UiTheme;
  muted: boolean;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleTheme: () => void;
  onSelectSpecial: (id: AbilityId) => void;
}

function abilityIcon(id: AbilityId) {
  switch (id) {
    case 'focus_bolt':
      return <Zap size={18} />;
    case 'quick_dash':
      return <Wind size={18} />;
    case 'focus_pulse':
      return <Radar size={18} />;
    case 'mute_shield':
      return <Shield size={18} />;
    case 'time_bubble':
      return <Clock size={18} />;
    case 'flow_state':
      return <Flame size={18} />;
  }
}

export function Hud({
  hud,
  minimap,
  character,
  uiTheme,
  muted,
  onPause,
  onToggleMute,
  onToggleTheme,
  onSelectSpecial,
}: Props) {
  const miniRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = miniRef.current;
    if (!canvas || !minimap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const sx = w / minimap.worldWidth;
    const sy = h / minimap.worldHeight;
    const isNight = hud.timeOfDay === 'night';

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isNight ? '#1D2D36' : '#7CB06C';
    ctx.fillRect(0, 0, w, h);

    // Roads
    ctx.fillStyle = isNight ? '#344057' : '#858C99';
    for (const r of ROADS) {
      if (r.orientation === 'plaza') {
        ctx.fillStyle = isNight ? '#3D4861' : '#DFCFAF';
        ctx.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy);
        ctx.fillStyle = isNight ? '#344057' : '#858C99';
      } else {
        ctx.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy);
      }
    }

    // Buildings
    for (const b of BUILDINGS) {
      ctx.fillStyle = isNight ? '#1B2A3A' : b.roofColorDay;
      ctx.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy);
    }

    // Fountain
    ctx.fillStyle = '#52C4DF';
    ctx.beginPath();
    ctx.arc(FOUNTAIN_CENTER.x * sx, FOUNTAIN_CENTER.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();

    // Hazard zones
    for (const hz of minimap.hazardZones) {
      ctx.fillStyle = 'rgba(214, 69, 80, 0.45)';
      ctx.beginPath();
      ctx.arc(hz.x * sx, hz.y * sy, Math.max(3, hz.radius * sx), 0, Math.PI * 2);
      ctx.fill();
    }

    // Collectibles
    for (const c of minimap.collectibles) {
      const isMission =
        c.kind === 'research_paper' ||
        c.kind === 'project_file' ||
        c.kind === 'lecture_note' ||
        c.kind === 'circuit_component' ||
        c.kind === 'submission_packet';
      ctx.fillStyle = isMission ? '#F4B942' : '#45C4B0';
      ctx.beginPath();
      ctx.arc(c.x * sx, c.y * sy, isMission ? 3.5 : 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spawn warnings
    for (const sw of minimap.spawnWarnings) {
      ctx.strokeStyle = '#FF5F6D';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sw.x * sx, sw.y * sy, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Enemies
    for (const e of minimap.enemies) {
      ctx.fillStyle = e.isBoss ? '#FF2E4D' : e.isElite ? '#F0A202' : '#E85D3F';
      ctx.beginPath();
      ctx.arc(e.x * sx, e.y * sy, e.isBoss ? 5.2 : e.isElite ? 3.4 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Objective beacon ring
    if (minimap.objectiveX !== null && minimap.objectiveY !== null) {
      ctx.strokeStyle = minimap.objectiveType === 'boss' ? '#FF2E4D' : '#F7C948';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(minimap.objectiveX * sx, minimap.objectiveY * sy, 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player chevron
    ctx.save();
    ctx.translate(minimap.playerX * sx, minimap.playerY * sy);
    ctx.rotate(minimap.playerAngle);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#141926';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(5.5, 0);
    ctx.lineTo(-4, -3.5);
    ctx.lineTo(-4, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [minimap, hud.timeOfDay]);

  const hpPct = Math.max(0, Math.min(100, (hud.health / Math.max(1, hud.maxHealth)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100));

  return (
    <div className="hud-layer">
      {/* Top Perimeter */}
      <div>
        <div className="hud-top-row">
          {/* Vitals */}
          <div className="hud-card hud-vitals">
            <div className="hud-vitals-header">
              <span className="hud-char-name">{CHARACTER_META[character].name}</span>
              <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
                {hud.health}/{hud.maxHealth} HP
              </span>
            </div>
            <div className="bar-track" aria-label={`Health ${hud.health} of ${hud.maxHealth}`}>
              <div className={`bar-fill-hp ${hpPct <= 30 ? 'low' : ''}`} style={{ width: `${hpPct}%` }} />
            </div>
            {hud.shield > 0 && (
              <div className="bar-track" aria-label={`Shield ${hud.shield}`}>
                <div className="bar-fill-shield" style={{ width: `${shieldPct}%` }} />
              </div>
            )}
            <div className="hud-meta-line">
              <span className="mono">SCORE {hud.score}</span>
              {hud.combo > 1 ? (
                <span className="badge badge-accent">{hud.combo}x COMBO</span>
              ) : (
                <span className="mono">{hud.focusSparks} SPARKS</span>
              )}
            </div>
          </div>

          {/* Objective & Wave */}
          <div className="hud-card hud-objective">
            <div className="hud-obj-title">
              <span className="badge badge-primary">L{hud.levelNumber}</span>
              <span>{hud.levelTitle}</span>
            </div>
            <div className="hud-obj-desc">{hud.objectiveText}</div>
            <div className="hud-obj-pills">
              <span className="badge badge-accent">
                {hud.collectiblesGathered}/{hud.collectiblesRequired} {hud.collectibleLabel}
              </span>
              <span className="badge badge-secondary">
                Wave {Math.max(1, hud.waveCurrent)}/{hud.waveTotal}
              </span>
              {hud.aiSource === 'gemini' && (
                <span className="badge badge-success">
                  <Sparkles size={11} />
                  Gemini Live
                </span>
              )}
            </div>
          </div>

          {/* Quick Utility Actions */}
          <div className="hud-right-col hud-interactive">
            <div className="hud-quick-btns">
              <button
                type="button"
                className="icon-btn"
                onClick={onToggleTheme}
                aria-label="Toggle light or dark interface theme"
                title={`UI: ${uiTheme}`}
              >
                {uiTheme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
              <button type="button" className="icon-btn" onClick={onPause} aria-label="Pause game">
                <Pause size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Active Boss Health Bar */}
        {hud.boss && (
          <div className="hud-boss-wrap" role="status" aria-label={`Boss ${hud.boss.title}`}>
            <div className="hud-boss-top">
              <div>
                <span className="hud-boss-name">{hud.boss.title}</span>{' '}
                <span className="hud-boss-sub">• {hud.boss.subtitle}</span>
              </div>
              <span className="mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--danger)' }}>
                {hud.boss.hp}/{hud.boss.maxHp} {hud.boss.phase >= 2 ? '• PHASE 2' : ''}
              </span>
            </div>
            <div className="bar-track" style={{ height: 12 }}>
              <div
                className="bar-fill-boss"
                style={{ width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Perimeter: Abilities + Interact Prompt + Minimap */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {hud.interactPrompt && <div className="interact-prompt">{hud.interactPrompt}</div>}
        <div className="hud-bottom-row">
          <div className="ability-bar hud-interactive" aria-label="Player abilities">
            {hud.abilities.map((ab) => {
              const isSpecialChoice = ['mute_shield', 'time_bubble', 'flow_state'].includes(ab.id);
              const isEquipped = hud.equippedSpecial === ab.id;
              const cdSec = (ab.remainingMs / 1000).toFixed(1);
              return (
                <button
                  key={ab.id}
                  type="button"
                  title={`${ab.name} (${ab.keyBind}) — ${ab.description}`}
                  className={`ability-slot ${!ab.unlocked ? 'locked' : ab.remainingMs <= 0 ? 'ready' : ''} ${
                    isEquipped || ab.activeMs > 0 ? 'active' : ''
                  }`}
                  onClick={() => {
                    if (isSpecialChoice && ab.unlocked) onSelectSpecial(ab.id);
                  }}
                >
                  {ab.unlocked ? abilityIcon(ab.id) : <Lock size={15} />}
                  <span className="ability-key">
                    {isSpecialChoice ? (isEquipped ? 'Q ★' : 'Q') : ab.keyBind.split(' ')[0]}
                  </span>
                  {ab.unlocked && ab.remainingMs > 120 && (
                    <span className="ability-cd-mask">{cdSec}</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="minimap-card">
            <canvas ref={miniRef} width={186} height={124} className="minimap-canvas" />
            <div className="minimap-caption">
              <span>{hud.currentLocation}</span>
              <span>{hud.activeRoute}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
