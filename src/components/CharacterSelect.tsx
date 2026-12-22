import { useEffect, useRef } from 'react';
import { Check, Play, X } from 'lucide-react';
import { drawCharacterFrame } from '../game/art/CharacterDraw';
import { CHARACTER_META, type CharacterId } from '../types/game';

interface CharacterPreviewCanvasProps {
  character: CharacterId;
  active: boolean;
}

function CharacterPreviewCanvas({ character, active }: CharacterPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      // Gently sway facing slightly left/right during preview so 3/4 details shine
      const facingAngle = Math.PI * 0.5 + Math.sin(t * 0.85) * 0.38;
      drawCharacterFrame(
        ctx,
        canvas.width,
        canvas.height,
        {
          character,
          animState: active ? (t % 5 > 3.6 ? 'victory' : 'idle_alt') : 'idle',
          facingAngle,
          time: t,
          animProgress: (t % 1.2) / 1.2,
          speedRatio: 0,
          shieldActive: false,
          flowActive: active,
          speedBoostActive: false,
          hitFlash: false,
        },
        1.82
      );
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [character, active]);

  return <canvas ref={canvasRef} width={220} height={220} aria-label={`${CHARACTER_META[character].name} animated preview`} />;
}

interface Props {
  selected: CharacterId;
  onSelect: (id: CharacterId) => void;
  onPlay: () => void;
  onClose: () => void;
  playLabel?: string;
}

export function CharacterSelect({ selected, onSelect, onPlay, onClose, playLabel = 'Enter Campus' }: Props) {
  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-labelledby="char-select-title">
      <div className="modal-card wide">
        <div className="modal-header">
          <div>
            <h2 id="char-select-title" className="modal-title">
              Choose Your Student
            </h2>
            <p className="modal-subtitle">
              Both protagonists share identical stats and abilities — pick the vibe you want to lead into battle.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close character selection">
            <X size={18} />
          </button>
        </div>

        <div className="char-select-grid">
          {(['boy', 'girl'] as CharacterId[]).map((id) => {
            const meta = CHARACTER_META[id];
            const isSel = selected === id;
            return (
              <button
                key={id}
                type="button"
                className={`char-card ${isSel ? 'selected' : ''}`}
                onClick={() => onSelect(id)}
                aria-pressed={isSel}
              >
                {isSel && (
                  <span className="char-check">
                    <Check size={12} style={{ verticalAlign: '-1px', marginRight: 3 }} />
                    Selected
                  </span>
                )}
                <div className="char-stage">
                  <CharacterPreviewCanvas character={id} active={isSel} />
                </div>
                <h3 className="char-card-name">{meta.name}</h3>
                <div className="char-card-role">
                  {meta.title} • {meta.style}
                </div>
                <p className="char-card-bio">{meta.bio}</p>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Back
          </button>
          <button type="button" className="btn btn-primary btn-lg" onClick={onPlay}>
            <Play size={18} />
            {playLabel} as {CHARACTER_META[selected].name}
          </button>
        </div>
      </div>
    </div>
  );
}
