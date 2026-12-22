import { useEffect, useRef } from 'react';
import {
  Clock,
  Flame,
  Lock,
  Moon,
  Pause,
  Radar,
  Shield,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { BUILDINGS, FOUNTAIN_CENTER, ROADS } from '../data/campusMapData';
import { drawCharacterFrame } from '../game/art/CharacterDraw';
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

function HeroPortrait({ character, lowHp }: { character: CharacterId; lowHp: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.save();
    // Zoom & shift down so face, hair, eyes, and collar sit dead-center in the circular portrait!
    ctx.translate(0, 42);
    drawCharacterFrame(
      ctx,
      c.width,
      c.height,
      {
        character,
        animState: lowHp ? 'hit' : 'idle_alt',
        facingAngle: Math.PI * 0.5,
        time: 0.4,
        animProgress: 0.1,
        speedRatio: 0,
        shieldActive: false,
        flowActive: false,
        speedBoostActive: false,
        hitFlash: false,
      },
      1.32
    );
    ctx.restore();
  }, [character, lowHp]);
  return <canvas ref={ref} width={88} height={88} className="hud-portrait-canvas" aria-hidden="true" />;
}

function abilityIcon(id: AbilityId) {
  switch (id) {
    case 'focus_bolt':
      return <Zap size={16} />;
    case 'quick_dash':
      return <Wind size={16} />;
    case 'focus_pulse':
      return <Radar size={16} />;
    case 'mute_shield':
      return <Shield size={16} />;
    case 'time_bubble':
      return <Clock size={16} />;
    case 'flow_state':
      return <Flame size={16} />;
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
    ctx.fillStyle = isNight ? '#192833' : '#73AB65';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = isNight ? '#313D54' : '#7E8694';
    for (const r of ROADS) {
      if (r.orientation === 'plaza') {
        ctx.fillStyle = isNight ? '#3B4761' : '#E2D2B4';
        ctx.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy);
        ctx.fillStyle = isNight ? '#313D54' : '#7E8694';
      } else {
        ctx.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy);
      }
    }

    for (const b of BUILDINGS) {
      ctx.fillStyle = isNight ? '#192736' : b.roofColorDay;
      ctx.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy);
    }

    ctx.fillStyle = '#52C4DF';
    ctx.beginPath();
    ctx.arc(FOUNTAIN_CENTER.x * sx, FOUNTAIN_CENTER.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    for (const hz of minimap.hazardZones) {
      ctx.fillStyle = 'rgba(214, 69, 80, 0.5)';
      ctx.beginPath();
      ctx.arc(hz.x * sx, hz.y * sy, Math.max(2.5, hz.radius * sx), 0, Math.PI * 2);
      ctx.fill();
    }

    for (const c of minimap.collectibles) {
      const isMission =
        c.kind === 'research_paper' ||
        c.kind === 'project_file' ||
        c.kind === 'lecture_note' ||
        c.kind === 'circuit_component' ||
        c.kind === 'submission_packet';
      ctx.fillStyle = isMission ? '#F4B942' : '#45C4B0';
      ctx.beginPath();
      ctx.arc(c.x * sx, c.y * sy, isMission ? 3.2 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const sw of minimap.spawnWarnings) {
      ctx.strokeStyle = '#FF5F6D';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(sw.x * sx, sw.y * sy, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const e of minimap.enemies) {
      ctx.fillStyle = e.isBoss ? '#FF2E4D' : e.isElite ? '#F0A202' : '#E85D3F';
      ctx.beginPath();
      ctx.arc(e.x * sx, e.y * sy, e.isBoss ? 4.8 : e.isElite ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (minimap.objectiveX !== null && minimap.objectiveY !== null) {
      ctx.strokeStyle = minimap.objectiveType === 'boss' ? '#FF2E4D' : '#F7C948';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(minimap.objectiveX * sx, minimap.objectiveY * sy, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(minimap.playerX * sx, minimap.playerY * sy);
    ctx.rotate(minimap.playerAngle);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#141926';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-3.5, -3);
    ctx.lineTo(-3.5, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [minimap, hud.timeOfDay]);

  const hpPct = Math.max(0, Math.min(100, (hud.health / Math.max(1, hud.maxHealth)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100));
  const unlockedAbilities = hud.abilities.filter((a) => a.unlocked);
  const lockedCount = hud.abilities.length - unlockedAbilities.length;

  return (
    <div className="hud-layer">
      {/* Compact Peripheral Top Row */}
      <div>
        <div className="hud-top-row">
          {/* Sleek Hero Portrait + Slanted HP Bar */}
          <div className="hud-vitals-bar">
            <div className="hud-portrait-ring">
              <HeroPortrait character={character} lowHp={hpPct <= 30} />
            </div>
            <div className="hud-vitals-stack">
              <div className="hud-vitals-top">
                <span className="hud-char-name">{CHARACTER_META[character].name}</span>
                <span className="mono hud-hp-num">
                  {hud.health}/{hud.maxHealth}
                </span>
              </div>
              <div className="hud-bar-shell" aria-label={`Health ${hud.health} of ${hud.maxHealth}`}>
                <div
                  className={`hud-bar-hp ${hpPct <= 30 ? 'low' : ''}`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              {hud.shield > 0 && (
                <div className="hud-bar-shell shield" aria-label={`Shield ${hud.shield}`}>
                  <div className="hud-bar-shield" style={{ width: `${shieldPct}%` }} />
                </div>
              )}
              <div className="hud-stat-chips">
                <span className="mono">{hud.score} PTS</span>
                {hud.focusSparks > 0 && <span className="mono">• {hud.focusSparks}✦</span>}
                {hud.combo > 1 && <span className="hud-combo-chip">{hud.combo}x</span>}
              </div>
            </div>
          </div>

          {/* Slim Single-Strip Mission Objective Pill (NO GEMINI LIVE badge!) */}
          <div className="hud-mission-strip">
            <span className="hud-lvl-tag">L{hud.levelNumber}</span>
            <div className="hud-mission-copy">
              <span className="hud-mission-name">{hud.levelTitle}</span>
              <span className="hud-mission-sep">•</span>
              <span className="hud-mission-obj">{hud.objectiveText}</span>
            </div>
            <div className="hud-mission-counters">
              <span className="hud-counter-chip gold mono">
                {hud.collectiblesGathered}/{hud.collectiblesRequired}
              </span>
              <span className="hud-counter-chip wave mono">
                W{Math.max(1, hud.waveCurrent)}/{hud.waveTotal}
              </span>
            </div>
          </div>

          {/* Compact Utility Buttons */}
          <div className="hud-quick-btns hud-interactive">
            <button
              type="button"
              className="hud-util-btn"
              onClick={onToggleTheme}
              aria-label="Toggle light or dark interface theme"
              title={`UI Theme: ${uiTheme}`}
            >
              {uiTheme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              type="button"
              className="hud-util-btn"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <button
              type="button"
              className="hud-util-btn"
              onClick={onPause}
              aria-label="Pause game"
            >
              <Pause size={15} />
            </button>
          </div>
        </div>

        {/* Dramatic Compact Boss Health Strip */}
        {hud.boss && (
          <div className="hud-boss-strip" role="status" aria-label={`Boss ${hud.boss.title}`}>
            <div className="hud-boss-top">
              <span className="hud-boss-name">{hud.boss.title}</span>
              <span className="hud-boss-sub">{hud.boss.subtitle}</span>
              <span className="mono hud-boss-hp-num">
                {hud.boss.hp}/{hud.boss.maxHp}
                {hud.boss.phase >= 2 ? ' • P2' : ''}
              </span>
            </div>
            <div className="hud-bar-shell boss">
              <div
                className="hud-bar-boss"
                style={{ width: `${Math.max(0, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Peripheral Row: Compact Hotbar + Sleek Minimap */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {hud.interactPrompt && <div className="interact-prompt">{hud.interactPrompt}</div>}
        <div className="hud-bottom-row">
          {/* Compact Hotbar showing unlocked abilities prominently */}
          <div className="hud-hotbar hud-interactive" aria-label="Player abilities">
            {unlockedAbilities.map((ab) => {
              const isSpecialChoice = ['mute_shield', 'time_bubble', 'flow_state'].includes(ab.id);
              const isEquipped = hud.equippedSpecial === ab.id;
              const cdPct = ab.cooldownMs > 0 ? Math.min(100, (ab.remainingMs / ab.cooldownMs) * 100) : 0;
              const cdSec = (ab.remainingMs / 1000).toFixed(1);
              return (
                <button
                  key={ab.id}
                  type="button"
                  title={`${ab.name} (${ab.keyBind}) — ${ab.description}`}
                  className={`hud-slot ${ab.remainingMs <= 0 ? 'ready' : 'cooling'} ${
                    isEquipped || ab.activeMs > 0 ? 'active' : ''
                  }`}
                  onClick={() => {
                    if (isSpecialChoice) onSelectSpecial(ab.id);
                  }}
                >
                  {abilityIcon(ab.id)}
                  <span className="hud-slot-key">
                    {isSpecialChoice ? 'Q' : ab.keyBind.split(' ')[0]}
                  </span>
                  {ab.remainingMs > 120 && (
                    <>
                      <span className="hud-slot-fill" style={{ height: `${cdPct}%` }} />
                      <span className="hud-slot-cd mono">{cdSec}</span>
                    </>
                  )}
                </button>
              );
            })}
            {lockedCount > 0 && (
              <div className="hud-locked-pill" title={`${lockedCount} abilities unlock in later levels`}>
                <Lock size={11} />
                <span className="mono">+{lockedCount}</span>
              </div>
            )}
          </div>

          <div className="hud-minimap-wrap">
            <canvas ref={miniRef} width={156} height={104} className="hud-minimap-canvas" />
            <div className="hud-minimap-label">
              <span>{hud.currentLocation}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
