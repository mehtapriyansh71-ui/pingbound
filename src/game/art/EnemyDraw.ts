import type { BossId, EnemyType } from '../../types/game';

/**
 * PINGBOUND Studio-Grade Enemy & Boss Illustrated Renderer
 * Enemies are baked as crisp 10-frame cyclic 128x128 sprite sheets (full 0..2PI cycle)
 * so every frame shows genuine pose progression (wing strokes, leg stride, slime wave,
 * independent hydra heads, heartbeat pulse). Bosses render live at 280x280.
 */

function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawEnemyFrame(
  ctx: CanvasRenderingContext2D,
  size: number,
  type: EnemyType,
  cycleAngle: number, // 0..2*PI for seamless cyclic sprite sheet!
  attackTelegraph = false,
  hitFlash = false
): void {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const s = size / 100;
  ctx.scale(s, s);

  const cx = 50;
  const cy = 56;
  const outline = '#181E2B';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;

  const sin1 = Math.sin(cycleAngle);
  const cos1 = Math.cos(cycleAngle);
  const bounce = sin1 * 4.2;

  // Soft grounded contact shadow
  const shScale = Math.max(0.76, 1 - bounce * 0.025);
  ctx.fillStyle = 'rgba(18, 24, 38, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, 86, 23 * shScale, 7.2 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (type === 'ping_sprite') {
    ctx.translate(cx, cy + bounce);
    // Crisp chime sound arcs
    ctx.strokeStyle = 'rgba(240, 162, 2, 0.65)';
    ctx.lineWidth = 1.8;
    const chime = 0.5 + 0.5 * Math.abs(sin1);
    ctx.beginPath();
    ctx.arc(-22, -10, 8 + chime * 4, Math.PI * 0.8, Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(22, -10, 8 + chime * 4, -Math.PI * 0.35, Math.PI * 0.2);
    ctx.stroke();

    // Articulated feathered fluttering wings
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    const flap = Math.sin(cycleAngle * 2) * 0.55;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 16, -2);
      ctx.rotate(side * (-0.25 + flap));
      const wg = ctx.createLinearGradient(0, -6, side * 16, 6);
      wg.addColorStop(0, '#FFF8EE');
      wg.addColorStop(1, '#FFD4C2');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(side * 10, -10, side * 20, -4, side * 17, 4);
      ctx.bezierCurveTo(side * 12, 8, side * 4, 6, 0, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Golden-coral notification bell body with specular gradient
    const bg = ctx.createLinearGradient(-16, -20, 16, 18);
    bg.addColorStop(0, attackTelegraph ? '#FF9466' : '#FFD96E');
    bg.addColorStop(0.55, attackTelegraph ? '#FF5E3A' : '#F4B02A');
    bg.addColorStop(1, '#CC7318');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-16.5, 11);
    ctx.bezierCurveTo(-19, -15, -8, -21, 0, -21);
    ctx.bezierCurveTo(8, -21, 19, -15, 16.5, 11);
    ctx.lineTo(20.5, 16.5);
    ctx.lineTo(-20.5, 16.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bell rim highlight & clapper
    ctx.fillStyle = '#FFE8A3';
    rr(ctx, -17, 11.5, 34, 4, 2);
    ctx.fill();
    ctx.fillStyle = '#E05336';
    ctx.beginPath();
    ctx.arc(sin1 * 2.5, 19, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Specular shine
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-7, -9, 3.8, 6.2, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Bright red unread badge
    ctx.fillStyle = '#D93B48';
    ctx.beginPath();
    ctx.arc(13.5, -13, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 10.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', 13.5, -12.5);

    // Expressive mischievous eyes & smirk
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-5.5, 1, 3.6, 4.5, 0, 0, Math.PI * 2);
    ctx.ellipse(5.5, 1, 3.6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(-5, 1.2, 2.0, 0, Math.PI * 2);
    ctx.arc(6, 1.2, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5.6, -0.2, 0.9, 0, Math.PI * 2);
    ctx.arc(5.4, -0.2, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 5.5, 4.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (type === 'heartbound') {
    const beat = 1 + Math.pow(Math.max(0, Math.sin(cycleAngle * 2)), 3) * 0.12;
    ctx.translate(cx, cy + bounce * 0.85);
    ctx.scale(beat, 2 - beat * 0.98 + 0.0);
    ctx.scale(1, 1);

    // Soft fluttering ribbon wings
    const flap = Math.sin(cycleAngle) * 0.35;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 18, -4);
      ctx.rotate(side * (-0.3 + flap));
      ctx.fillStyle = '#FFEAF1';
      ctx.beginPath();
      ctx.ellipse(side * 8, 0, 10, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFB8CF';
      ctx.beginPath();
      ctx.ellipse(side * 6, 0.5, 5, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Plump cel-shaded heart creature body
    const hg = ctx.createRadialGradient(-8, -10, 4, 0, 4, 30);
    hg.addColorStop(0, '#FF8AA9');
    hg.addColorStop(0.55, attackTelegraph ? '#FF3D73' : '#E04D78');
    hg.addColorStop(1, '#A6284F');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.bezierCurveTo(-31, 3, -29, -27, 0, -11);
    ctx.bezierCurveTo(29, -27, 31, 3, 0, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gloss curve
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-10, -9.5, 5.2, 3.0, -0.55, 0, Math.PI * 2);
    ctx.fill();

    // Cheek blush + sparkling pleading eyes
    ctx.fillStyle = 'rgba(255, 212, 228, 0.65)';
    ctx.beginPath();
    ctx.ellipse(-10.5, 3.5, 4.0, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(10.5, 3.5, 4.0, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const ex of [-5.8, 5.8]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, -0.5, 3.6, 4.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2B1622';
      ctx.beginPath();
      ctx.arc(ex, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.9, -1.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cute pleading brows + tiny smile
    ctx.strokeStyle = '#6E1834';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-9, -6.5);
    ctx.lineTo(-3, -8);
    ctx.moveTo(9, -6.5);
    ctx.lineTo(3, -8);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.arc(0, 5.2, 4.0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (type === 'fomo_runner') {
    const stride = sin1;
    const hop = Math.abs(cos1) * 5.2;
    ctx.translate(cx, cy - hop);
    ctx.rotate(0.16 + stride * 0.05);

    // Alternating running legs & glowing sneakers
    const drawRunnerLeg = (ox: number, swing: number, isFront: boolean) => {
      ctx.save();
      ctx.translate(ox, 11);
      ctx.rotate(swing * 0.72);
      ctx.fillStyle = isFront ? '#1B5E56' : '#12423D';
      rr(ctx, -3.8, 0, 7.6, 11, 3.5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F4B942';
      rr(ctx, -4.5, 8.5, 12.5, 6.2, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF6';
      ctx.fillRect(-4, 12.5, 11.5, 2);
      ctx.restore();
    };
    drawRunnerLeg(-7, -stride, false);
    drawRunnerLeg(6, stride, true);

    // Flowing invite scarf trailing with real wave lag
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.moveTo(-9, -5);
    ctx.bezierCurveTo(-22, -13 + sin1 * 6, -30, -2 - cos1 * 5, -36, 4 + sin1 * 4);
    ctx.lineTo(-29, 10 + sin1 * 3);
    ctx.bezierCurveTo(-21, 3, -15, 0, -9, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Energetic torpedo body with cel-shade
    const fg = ctx.createLinearGradient(-18, -16, 18, 16);
    fg.addColorStop(0, attackTelegraph ? '#FF9A4D' : '#3ABFAD');
    fg.addColorStop(0.6, attackTelegraph ? '#E85D3F' : '#259184');
    fg.addColorStop(1, '#176259');
    ctx.fillStyle = fg;
    rr(ctx, -18, -16, 36, 30, 12.5);
    ctx.fill();
    ctx.stroke();

    // Sports headband + lightning emblem
    ctx.fillStyle = '#E85D3F';
    rr(ctx, -18, -10, 36, 7.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE48F';
    ctx.beginPath();
    ctx.moveTo(1, -10);
    ctx.lineTo(-2, -6);
    ctx.lineTo(1, -6);
    ctx.lineTo(-1, -2.5);
    ctx.lineTo(4, -7);
    ctx.lineTo(1, -7);
    ctx.closePath();
    ctx.fill();

    // Pumping arms
    ctx.save();
    ctx.translate(15, 2);
    ctx.rotate(-stride * 0.8);
    ctx.fillStyle = '#259184';
    rr(ctx, -3, -3, 12, 7.5, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Hyped eyes + wide toothy grin
    for (const ex of [-5, 7.5]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, 2, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(ex + 1.1, 2, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFF9E8';
    rr(ctx, -5, 8, 14, 5.2, 2.5);
    ctx.fill();
    ctx.stroke();
  } else if (type === 'scroll_slime') {
    const sx = 1 + sin1 * 0.11;
    const sy = 1 - sin1 * 0.1;
    ctx.translate(cx, cy + 12);
    ctx.scale(sx, sy);

    // Translucent layered gel body
    const sg = ctx.createRadialGradient(-8, -14, 5, 0, 2, 28);
    sg.addColorStop(0, '#B89EFF');
    sg.addColorStop(0.55, attackTelegraph ? '#9462FF' : '#7452DC');
    sg.addColorStop(1, '#442A99');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(-25, 11);
    ctx.bezierCurveTo(-28, -22, 28, -22, 25, 11);
    ctx.bezierCurveTo(21, 18, -21, 18, -25, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Floating mini reel bubbles inside gel
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.arc(-15, 2 + sin1 * 3, 2.8, 0, Math.PI * 2);
    ctx.arc(16, -2 - cos1 * 3, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Embedded scrolling smartphone feed screen
    ctx.fillStyle = '#191430';
    rr(ctx, -12.5, -13, 25, 19, 4.5);
    ctx.fill();
    ctx.stroke();
    const scrollPx = ((cycleAngle / (Math.PI * 2)) * 18) % 18;
    ctx.save();
    rr(ctx, -11, -11.5, 22, 16, 3.5);
    ctx.clip();
    ctx.fillStyle = '#43E0C6';
    rr(ctx, -9, -11 + scrollPx - 8, 18, 6, 2);
    ctx.fill();
    ctx.fillStyle = '#FF6D9B';
    rr(ctx, -9, -2 + scrollPx - 8, 13, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#F4B942';
    rr(ctx, -9, 6 + scrollPx - 8, 16, 5, 2);
    ctx.fill();
    ctx.restore();

    // Glossy gel specular arc
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-12, -14.5, 5.2, 2.6, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Hypnotized sleepy eyes
    for (const ex of [-6.5, 6.5]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, 10, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(ex, 10, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'group_chat_gremlin') {
    ctx.translate(cx, cy + bounce * 0.72);
    // Curved mischievous chat horns
    ctx.fillStyle = '#2B5391';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 14, -13);
      ctx.quadraticCurveTo(s * 26, -24, s * 20, -30);
      ctx.quadraticCurveTo(s * 14, -22, s * 7, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Stubby bouncing feet
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#203C6B';
      ctx.beginPath();
      ctx.ellipse(s * 9, 19 + s * sin1 * 2.5, 5.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Glossy speech-bubble body
    const gg = ctx.createLinearGradient(-22, -16, 22, 18);
    gg.addColorStop(0, attackTelegraph ? '#6BA8FF' : '#4E86D9');
    gg.addColorStop(1, '#264E8E');
    ctx.fillStyle = gg;
    rr(ctx, -22, -16, 44, 32, 12);
    ctx.fill();
    ctx.stroke();
    // Bubble tail
    ctx.beginPath();
    ctx.moveTo(-10, 15);
    ctx.lineTo(-19, 25);
    ctx.lineTo(0, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Animated typing indicator dots!
    for (let i = 0; i < 3; i++) {
      const dy = Math.sin(cycleAngle * 2 - i * 1.1) * 2.8;
      ctx.fillStyle = '#FFE47A';
      ctx.beginPath();
      ctx.arc(-9.5 + i * 9.5, -5.5 + dy, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.lineWidth = 2.4;

    // Wide grinning mouth
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, -11.5, 4.5, 23, 7.5, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-4, 5);
    ctx.lineTo(-4, 11.5);
    ctx.moveTo(4, 5);
    ctx.lineTo(4, 11.5);
    ctx.stroke();
  } else if (type === 'fomo_beast') {
    const stomp = Math.abs(sin1) * 4.5;
    ctx.translate(cx, cy - stomp * 0.4 + 2);

    // Big swinging gauntlets with gold wristbands
    for (const side of [-1, 1]) {
      const armY = 2 + side * sin1 * 8;
      ctx.fillStyle = '#B83F22';
      ctx.beginPath();
      ctx.arc(side * 28, armY, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F4B942';
      ctx.fillRect(side * 22 - 4, armY - 4, 8, 8);
    }

    // Hulking horned torso
    const bg = ctx.createLinearGradient(-26, -24, 26, 22);
    bg.addColorStop(0, attackTelegraph ? '#FF8759' : '#E86A42');
    bg.addColorStop(1, '#99341C');
    ctx.fillStyle = bg;
    rr(ctx, -25, -24, 50, 46, 15);
    ctx.fill();
    ctx.stroke();

    // Party confetti crown
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.moveTo(-17, -23);
    ctx.lineTo(-12, -37);
    ctx.lineTo(-3, -26);
    ctx.lineTo(0, -39);
    ctx.lineTo(4, -26);
    ctx.lineTo(13, -37);
    ctx.lineTo(17, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing intense angled eyes + toothy roar mouth
    ctx.fillStyle = '#FFF7D6';
    ctx.beginPath();
    ctx.moveTo(-15, -7);
    ctx.lineTo(-3, -2);
    ctx.lineTo(-15, 3);
    ctx.closePath();
    ctx.moveTo(15, -7);
    ctx.lineTo(3, -2);
    ctx.lineTo(15, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#181E2B';
    rr(ctx, -13, 8, 26, 9, 4);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-10, 8.5, 4, 3.5);
    ctx.fillRect(6, 8.5, 4, 3.5);
  } else if (type === 'group_chat_hydra') {
    // 3 DISTINCT independently swaying heads!
    ctx.translate(cx, cy + 4);
    const heads = [
      { x: -23, y: -14, c: '#3B6FB6', ph: 0, flair: 'glasses' },
      { x: 23, y: -14, c: '#1F9D8F', ph: 2.1, flair: 'leaf' },
      { x: 0, y: -28, c: '#E85D3F', ph: 4.2, flair: 'shades' },
    ] as const;

    for (const h of heads) {
      const sx = h.x + Math.sin(cycleAngle + h.ph) * 4.5;
      const sy = h.y + Math.cos(cycleAngle + h.ph) * 3.5;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.quadraticCurveTo(sx * 0.45, sy + 16, sx, sy);
      ctx.stroke();
      ctx.strokeStyle = h.c;
      ctx.lineWidth = 5.2;
      ctx.stroke();
    }

    // Coiled base body
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#253864';
    ctx.beginPath();
    ctx.ellipse(0, 15, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Distinct heads with unique accessories!
    for (const h of heads) {
      const sx = h.x + Math.sin(cycleAngle + h.ph) * 4.5;
      const sy = h.y + Math.cos(cycleAngle + h.ph) * 3.5;
      ctx.fillStyle = attackTelegraph ? '#F7C948' : h.c;
      rr(ctx, sx - 13, sy - 10, 26, 20, 7.5);
      ctx.fill();
      ctx.stroke();
      if (h.flair === 'glasses') {
        ctx.strokeStyle = '#FFFDF8';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(sx - 9, sy - 5, 7, 6);
        ctx.strokeRect(sx + 2, sy - 5, 7, 6);
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.2;
      } else if (h.flair === 'shades') {
        ctx.fillStyle = '#181E2B';
        rr(ctx, sx - 10, sy - 5, 20, 6.5, 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(sx - 4.5, sy - 1.5, 2.6, 0, Math.PI * 2);
        ctx.arc(sx + 4.5, sy - 1.5, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7EE8A3';
        ctx.beginPath();
        ctx.ellipse(sx, sy - 13, 5, 3, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  if (hitFlash) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(0, 0, 100, 100);
  }

  ctx.restore();
}

export function drawBossFrame(
  ctx: CanvasRenderingContext2D,
  size: number,
  bossId: BossId,
  time: number,
  phase: number,
  telegraph: 'none' | 'slam' | 'barrage' | 'summon' | 'clone',
  hitFlash: boolean,
  isClone = false
): void {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const s = size / 220;
  ctx.scale(s, s);
  if (isClone) ctx.globalAlpha = 0.72;

  const cx = 110;
  const cy = 118;
  const outline = '#141926';
  const warn = telegraph !== 'none';

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.0;

  // Massive boss aura/shadow
  if (phase >= 2) {
    const aura = ctx.createRadialGradient(cx, cy, 28, cx, cy, 98);
    aura.addColorStop(0, 'rgba(232, 93, 63, 0.34)');
    aura.addColorStop(1, 'rgba(232, 93, 63, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 98, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = warn ? 'rgba(214, 69, 80, 0.38)' : 'rgba(14, 19, 32, 0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, 188, 68, 19, 0, 0, Math.PI * 2);
  ctx.fill();

  const hover = Math.sin(time * 4.5) * 6;
  ctx.translate(cx, cy + hover);

  if (bossId === 'cancelled_trip') {
    // === SIGNATURE BOSS: THE CANCELLED TRIP (Studio Edition!) ===
    // Orbiting sculpted location pins
    for (let i = 0; i < 3; i++) {
      const a = time * 2.1 + (i * Math.PI * 2) / 3;
      const px = Math.cos(a) * 80;
      const py = Math.sin(a) * 30 - 14;
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = i % 3 === 0 ? '#E85D3F' : i % 3 === 1 ? '#1F9D8F' : '#F4B942';
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.bezierCurveTo(-12, -2, -12, -16, 0, -16);
      ctx.bezierCurveTo(12, -16, 12, -2, 0, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF9F0';
      ctx.beginPath();
      ctx.arc(0, -6, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Flapping perforated boarding-pass wings!
    const flap = Math.sin(time * 7.5) * 0.25;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 52, -16);
      ctx.rotate(side * (-0.28 + flap));
      ctx.fillStyle = '#FAF3E3';
      rr(ctx, side === -1 ? -44 : 0, -19, 44, 32, 5);
      ctx.fill();
      ctx.stroke();
      // Header bar + barcode lines
      ctx.fillStyle = '#1F9D8F';
      ctx.fillRect(side === -1 ? -38 : 6, -13, 32, 7.5);
      ctx.fillStyle = '#E85D3F';
      ctx.fillRect(side === -1 ? -38 : 6, -1, 20, 4);
      ctx.fillStyle = '#2B3549';
      for (let bx = 0; bx < 5; bx++) {
        ctx.fillRect((side === -1 ? -38 : 6) + bx * 6, 6, 3, 4);
      }
      ctx.restore();
    }

    // Spinning rubber luggage wheels
    const wheelSpin = time * 6.5;
    for (const wx of [-34, 34]) {
      ctx.fillStyle = '#252E40';
      ctx.beginPath();
      ctx.arc(wx, 50, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#9CA8BE';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(wheelSpin) * 6.5, 50 + Math.sin(wheelSpin) * 6.5);
      ctx.lineTo(wx - Math.cos(wheelSpin) * 6.5, 50 - Math.sin(wheelSpin) * 6.5);
      ctx.stroke();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.0;
    }

    // Telescoping chrome handle crown
    ctx.strokeStyle = outline;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-24, -46);
    ctx.lineTo(-24, -72);
    ctx.lineTo(24, -72);
    ctx.lineTo(24, -46);
    ctx.stroke();
    ctx.strokeStyle = '#DCE2EC';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.0;

    // Cel-shaded teal travel suitcase body w/ corner bumpers
    const caseGrad = ctx.createLinearGradient(-56, -48, 56, 48);
    caseGrad.addColorStop(0, warn ? '#FF805C' : '#2FA2B6');
    caseGrad.addColorStop(0.55, warn ? '#E85D3F' : '#1E7A8C');
    caseGrad.addColorStop(1, '#124D59');
    ctx.fillStyle = caseGrad;
    rr(ctx, -56, -48, 112, 96, 19);
    ctx.fill();
    ctx.stroke();

    // Brass corner protectors
    ctx.fillStyle = '#333F56';
    for (const [bx, by] of [[-56, -48], [42, -48], [-56, 34], [42, 34]]) {
      rr(ctx, bx, by, 14, 14, 5);
      ctx.fill();
      ctx.stroke();
    }

    // Stitched leather harness straps + gold buckles
    for (const sx of [-35, 21]) {
      ctx.fillStyle = '#B86628';
      ctx.fillRect(sx, -48, 14, 96);
      ctx.strokeRect(sx, -48, 14, 96);
      ctx.fillStyle = '#F4B942';
      rr(ctx, sx - 2, -6, 18, 12, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Tilted GOA? travel decal sticker
    ctx.save();
    ctx.translate(0, -29);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#FFF8E5';
    rr(ctx, -20, -10, 40, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D64550';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOA?', 0, 0.5);
    ctx.restore();

    // Expressive furious-excited eyes
    for (const ex of [-19, 19]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, 6, 10.5, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(ex + (ex < 0 ? 2 : -2), 7.5, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, 4.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-31, -8);
    ctx.lineTo(-9, -1);
    ctx.moveTo(31, -8);
    ctx.lineTo(9, -1);
    ctx.stroke();
    ctx.lineWidth = 3.0;

    // Jagged grinning zipper mouth
    ctx.fillStyle = '#181E2B';
    rr(ctx, -21, 22, 42, 15, 6.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7C948';
    for (let tx = -15; tx <= 15; tx += 7.5) {
      ctx.fillRect(tx - 2.2, 23, 4.4, 6.5);
    }

    // Dynamic attack stamp badge!
    const stampText =
      telegraph === 'slam'
        ? 'CANCEL!'
        : telegraph === 'clone'
          ? 'MAYBE?'
          : telegraph === 'barrage'
            ? 'DELAYED!'
            : 'PENDING';
    ctx.save();
    ctx.translate(38, -36);
    ctx.rotate(0.24);
    ctx.fillStyle = warn ? '#C93246' : '#D64550';
    rr(ctx, -30, -11, 60, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 9.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(stampText, 0, 0.5);
    ctx.restore();
  } else if (bossId === 'ping_swarm_captain') {
    for (let i = 0; i < 4; i++) {
      const a = time * 2.8 + (i * Math.PI) / 2;
      ctx.fillStyle = '#E85D3F';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 68, Math.sin(a) * 25, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const bg = ctx.createLinearGradient(-50, -56, 50, 46);
    bg.addColorStop(0, warn ? '#FF9466' : '#FFE074');
    bg.addColorStop(0.6, warn ? '#FF5E3A' : '#F0A202');
    bg.addColorStop(1, '#B86614');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-48, 36);
    ctx.bezierCurveTo(-55, -50, -25, -58, 0, -58);
    ctx.bezierCurveTo(25, -58, 55, -50, 48, 36);
    ctx.lineTo(58, 46);
    ctx.lineTo(-58, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red 99+ shield
    ctx.fillStyle = '#D64550';
    ctx.beginPath();
    ctx.arc(38, -34, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('99+', 38, -33.5);
    // Glowing angry visor eyes
    ctx.fillStyle = '#181E2B';
    rr(ctx, -28, -14, 18, 17, 5);
    rr(ctx, 10, -14, 18, 17, 5);
    ctx.fill();
    ctx.fillStyle = '#FFF5CC';
    ctx.beginPath();
    ctx.arc(-19, -6, 4.5, 0, Math.PI * 2);
    ctx.arc(19, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (bossId === 'scroll_slime_king') {
    const sq = Math.sin(time * 4.2) * 0.065;
    ctx.scale(1 + sq, 1 - sq);
    const kg = ctx.createRadialGradient(-20, -20, 12, 0, 10, 78);
    kg.addColorStop(0, '#B89EFF');
    kg.addColorStop(0.55, warn ? '#9C63FF' : '#6A4BD1');
    kg.addColorStop(1, '#36217A');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.moveTo(-66, 42);
    ctx.bezierCurveTo(-72, -52, 72, -52, 66, 42);
    ctx.bezierCurveTo(46, 58, -46, 58, -66, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Jeweled gold crown
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.moveTo(-28, -36);
    ctx.lineTo(-34, -64);
    ctx.lineTo(-10, -47);
    ctx.lineTo(0, -70);
    ctx.lineTo(10, -47);
    ctx.lineTo(34, -64);
    ctx.lineTo(28, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E85D3F';
    ctx.beginPath();
    ctx.arc(0, -45, 5, 0, Math.PI * 2);
    ctx.fill();
    // Wide glowing feed screen visor
    ctx.fillStyle = '#151228';
    rr(ctx, -40, -19, 80, 44, 10);
    ctx.fill();
    ctx.stroke();
    const scrollOff = (time * 38) % 26;
    ctx.fillStyle = '#43E0C6';
    rr(ctx, -30, -10 + scrollOff * 0.5, 60, 8, 3);
    ctx.fill();
    ctx.fillStyle = '#FF6D9B';
    rr(ctx, -30, 5, 44, 8, 3);
    ctx.fill();
  } else if (bossId === 'group_chat_hydra_boss') {
    const heads = [
      { x: -48, y: -22, c: '#3B6FB6', ph: 0, flair: 'glasses' },
      { x: 48, y: -22, c: '#1F9D8F', ph: 2.1, flair: 'crown' },
      { x: 0, y: -52, c: '#E85D3F', ph: 4.1, flair: 'shades' },
    ] as const;
    for (const h of heads) {
      const sx = h.x + Math.sin(time * 4.5 + h.ph) * 8;
      const sy = h.y + Math.cos(time * 4 + h.ph) * 6;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 19;
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.quadraticCurveTo(sx * 0.48, sy + 28, sx, sy);
      ctx.stroke();
      ctx.strokeStyle = h.c;
      ctx.lineWidth = 11.5;
      ctx.stroke();
    }
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.0;
    ctx.fillStyle = '#253864';
    ctx.beginPath();
    ctx.ellipse(0, 36, 50, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const h of heads) {
      const sx = h.x + Math.sin(time * 4.5 + h.ph) * 8;
      const sy = h.y + Math.cos(time * 4 + h.ph) * 6;
      ctx.fillStyle = warn ? '#F7C948' : h.c;
      rr(ctx, sx - 26, sy - 19, 52, 38, 12.5);
      ctx.fill();
      ctx.stroke();
      if (h.flair === 'shades') {
        ctx.fillStyle = '#181E2B';
        rr(ctx, sx - 18, sy - 8, 36, 11, 3);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(sx - 9, sy - 2, 5.5, 0, Math.PI * 2);
        ctx.arc(sx + 9, sy - 2, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = outline;
        ctx.beginPath();
        ctx.arc(sx - 9, sy - 2, 2.5, 0, Math.PI * 2);
        ctx.arc(sx + 9, sy - 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // === FINAL BOSS: THE NOTIFICATION OVERLORD (Phase-reactive Climax!) ===
    const p2 = phase >= 2;
    // Orbiting multi-color notification plaques
    for (let i = 0; i < 6; i++) {
      const a = time * (p2 ? 3.4 : 2.1) + (i * Math.PI * 2) / 6;
      ctx.fillStyle = i % 3 === 0 ? '#D64550' : i % 3 === 1 ? '#F4B942' : '#1F9D8F';
      rr(ctx, Math.cos(a) * 80 - 13, Math.sin(a) * 34 - 11, 26, 22, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(Math.cos(a) * 80 - 6, Math.sin(a) * 34 - 2, 12, 3);
    }

    // Sweeping metallic storm-cape wings
    const wingLift = Math.sin(time * (p2 ? 10 : 6.5)) * 12;
    ctx.fillStyle = p2 ? '#8F1D2E' : '#282542';
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(-88, -20 + wingLift);
    ctx.lineTo(-68, 52);
    ctx.lineTo(0, 36);
    ctx.lineTo(68, 52);
    ctx.lineTo(88, -20 - wingLift);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored monolith chassis
    const cg = ctx.createLinearGradient(-46, -54, 46, 46);
    cg.addColorStop(0, p2 ? '#D93B4D' : '#2D3754');
    cg.addColorStop(1, p2 ? '#5E1320' : '#151B2B');
    ctx.fillStyle = cg;
    rr(ctx, -46, -54, 92, 100, 19);
    ctx.fill();
    ctx.stroke();

    // Cracked glowing phone-screen chest core
    ctx.fillStyle = warn ? '#FF758F' : '#E85D3F';
    rr(ctx, -32, -29, 64, 50, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF9F0';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('99+', 0, -4);
    // Dramatic lightning crack across core screen in Phase 2
    if (p2) {
      ctx.strokeStyle = '#FFF5B8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-22, -24);
      ctx.lineTo(-4, -10);
      ctx.lineTo(-10, 4);
      ctx.lineTo(18, 18);
      ctx.stroke();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.0;
    }

    // Razor golden Overlord Crown
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.moveTo(-38, -54);
    ctx.lineTo(-44, -82);
    ctx.lineTo(-18, -62);
    ctx.lineTo(0, -90);
    ctx.lineTo(18, -62);
    ctx.lineTo(44, -82);
    ctx.lineTo(38, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Piercing glowing eyes
    ctx.fillStyle = '#FFF8C4';
    ctx.beginPath();
    ctx.moveTo(-28, -42);
    ctx.lineTo(-8, -34);
    ctx.lineTo(-26, -30);
    ctx.closePath();
    ctx.moveTo(28, -42);
    ctx.lineTo(8, -34);
    ctx.lineTo(26, -30);
    ctx.closePath();
    ctx.fill();
  }

  if (hitFlash) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(-size, -size, size * 2, size * 2);
  }

  ctx.restore();
}
