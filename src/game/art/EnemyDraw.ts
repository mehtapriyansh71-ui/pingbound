import type { BossId, EnemyType } from '../../types/game';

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
  time: number,
  attackTelegraph = false,
  hitFlash = false
): void {
  ctx.save();
  ctx.clearRect(0, 0, size, size);
  const cx = size * 0.5;
  const cy = size * 0.56;
  const outline = '#1A202E';

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;

  // Ground shadow
  ctx.fillStyle = 'rgba(18, 24, 38, 0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, size * 0.84, size * 0.23, size * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounce = Math.sin(time * 7) * 3.5;

  if (type === 'ping_sprite') {
    ctx.translate(cx, cy + bounce);
    // Tiny fluttering wing arcs
    const wing = Math.sin(time * 18) * 0.35;
    ctx.fillStyle = '#FFE3D8';
    ctx.save();
    ctx.translate(-16, -2);
    ctx.rotate(-0.4 + wing);
    ctx.beginPath();
    ctx.ellipse(-7, 0, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(16, -2);
    ctx.rotate(0.4 - wing);
    ctx.beginPath();
    ctx.ellipse(7, 0, 8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Bell notification body
    ctx.fillStyle = attackTelegraph ? '#FF6B4A' : '#F4B942';
    ctx.beginPath();
    ctx.moveTo(-16, 12);
    ctx.quadraticCurveTo(-18, -14, 0, -18);
    ctx.quadraticCurveTo(18, -14, 16, 12);
    ctx.lineTo(19, 16);
    ctx.lineTo(-19, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bell clapper
    ctx.fillStyle = '#E85D3F';
    ctx.beginPath();
    ctx.arc(0, 18, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Unread red badge
    ctx.fillStyle = '#D64550';
    ctx.beginPath();
    ctx.arc(13, -12, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', 13, -11.5);

    // Expressive mischievous eyes
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(-5.5, 1, 2.5, 3.6, 0, 0, Math.PI * 2);
    ctx.ellipse(5.5, 1, 2.5, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6.2, -0.5, 1, 0, Math.PI * 2);
    ctx.arc(4.8, -0.5, 1, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'heartbound') {
    ctx.translate(cx, cy + bounce * 0.9);
    const beat = 1 + Math.sin(time * 9) * 0.06;
    ctx.scale(beat, beat);

    // Soft angel/devil mini wings
    const flap = Math.sin(time * 12) * 0.28;
    ctx.fillStyle = '#FFE4EE';
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 17, -4);
      ctx.rotate(s * (-0.3 + flap));
      ctx.beginPath();
      ctx.ellipse(s * 6, 0, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Heart body
    ctx.fillStyle = attackTelegraph ? '#FF477E' : '#E0527B';
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.bezierCurveTo(-28, 2, -26, -24, 0, -10);
    ctx.bezierCurveTo(26, -24, 28, 2, 0, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Shine
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-9, -8, 4.5, 2.8, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Playful pleading eyes + blush
    ctx.fillStyle = 'rgba(255, 210, 224, 0.7)';
    ctx.beginPath();
    ctx.ellipse(-10, 3, 3.8, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(10, 3, 3.8, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(-5.5, -1, 2.6, 3.8, 0, 0, Math.PI * 2);
    ctx.ellipse(5.5, -1, 2.6, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6.4, -2.5, 1.3, 0, Math.PI * 2);
    ctx.arc(4.6, -2.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 4.5, 4, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (type === 'fomo_runner') {
    const stride = Math.sin(time * 16);
    ctx.translate(cx, cy - Math.abs(stride) * 4);
    ctx.rotate(0.14);

    // Running legs
    ctx.fillStyle = '#1E5F58';
    rr(ctx, -10 + stride * 7, 10, 7, 11, 3);
    ctx.fill();
    ctx.stroke();
    rr(ctx, 3 - stride * 7, 10, 7, 11, 3);
    ctx.fill();
    ctx.stroke();

    // Flying invite scarf
    ctx.fillStyle = '#F0A202';
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(-24, -10 + stride * 5, -30, 0);
    ctx.lineTo(-24, 6);
    ctx.quadraticCurveTo(-16, 0, -10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dynamic torpedo mascot body
    ctx.fillStyle = attackTelegraph ? '#FF8A2B' : '#2A9D8F';
    rr(ctx, -17, -15, 34, 28, 12);
    ctx.fill();
    ctx.stroke();

    // Headband stripe
    ctx.fillStyle = '#E85D3F';
    ctx.fillRect(-17, -9, 34, 6);
    ctx.strokeRect(-17, -9, 34, 6);

    // Determined eyes + wide grin
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5, 1, 4, 0, Math.PI * 2);
    ctx.arc(7, 1, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(-4, 1, 1.9, 0, Math.PI * 2);
    ctx.arc(8, 1, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF7D6';
    rr(ctx, -5, 7, 12, 4.5, 2);
    ctx.fill();
    ctx.stroke();
  } else if (type === 'scroll_slime') {
    const squish = Math.sin(time * 5.2);
    ctx.translate(cx, cy + 8);
    ctx.scale(1 + squish * 0.08, 1 - squish * 0.08);

    // Translucent slime dome
    ctx.fillStyle = attackTelegraph ? '#9A6BFF' : '#7C5CE0';
    ctx.beginPath();
    ctx.moveTo(-22, 10);
    ctx.bezierCurveTo(-24, -18, 24, -18, 22, 10);
    ctx.bezierCurveTo(18, 15, -18, 15, -22, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Embedded mini phone-feed screen inside the slime!
    ctx.fillStyle = '#1D1836';
    rr(ctx, -11, -11, 22, 16, 4);
    ctx.fill();
    ctx.stroke();
    const barY = ((time * 18) % 10) - 5;
    ctx.fillStyle = '#43E0C6';
    ctx.fillRect(-7, -7 + Math.max(0, barY), 14, 3);
    ctx.fillStyle = '#FF7CA3';
    ctx.fillRect(-7, -2, 10, 2.5);

    // Gloss droplet highlight
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-11, -13, 4.5, 2.4, -0.45, 0, Math.PI * 2);
    ctx.fill();

    // Hypnotized sleepy eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6, 9, 2.5, 0, Math.PI * 2);
    ctx.arc(6, 9, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(-6, 9, 1.2, 0, Math.PI * 2);
    ctx.arc(6, 9, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'group_chat_gremlin') {
    ctx.translate(cx, cy + bounce * 0.75);
    // Tiny horn dots
    ctx.fillStyle = '#3B6FB6';
    ctx.beginPath();
    ctx.moveTo(-16, -12);
    ctx.lineTo(-22, -23);
    ctx.lineTo(-9, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, -12);
    ctx.lineTo(22, -23);
    ctx.lineTo(9, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Speech-bubble torso
    ctx.fillStyle = attackTelegraph ? '#4C8CE6' : '#3B6FB6';
    rr(ctx, -20, -14, 40, 29, 11);
    ctx.fill();
    ctx.stroke();
    // Bubble tail
    ctx.beginPath();
    ctx.moveTo(-10, 14);
    ctx.lineTo(-17, 23);
    ctx.lineTo(-1, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Three animated typing dots across forehead
    for (let i = 0; i < 3; i++) {
      const dy = Math.sin(time * 9 + i * 1.1) * 1.8;
      ctx.fillStyle = '#F7C948';
      ctx.beginPath();
      ctx.arc(-8 + i * 8, -4 + dy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mischievous grin
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, -10, 4, 20, 6.5, 3);
    ctx.fill();
    ctx.stroke();
  } else if (type === 'fomo_beast') {
    const stomp = Math.sin(time * 8) * 2.5;
    ctx.translate(cx, cy + stomp);
    // Big gauntlets
    ctx.fillStyle = '#C94D2B';
    ctx.beginPath();
    ctx.arc(-26, 4 + stomp, 10, 0, Math.PI * 2);
    ctx.arc(26, 4 - stomp, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chunky horned body
    ctx.fillStyle = attackTelegraph ? '#FF6A3D' : '#D95D39';
    rr(ctx, -24, -22, 48, 42, 14);
    ctx.fill();
    ctx.stroke();

    // Party confetti crown
    ctx.fillStyle = '#F0A202';
    ctx.beginPath();
    ctx.moveTo(-16, -22);
    ctx.lineTo(-10, -34);
    ctx.lineTo(0, -24);
    ctx.lineTo(10, -34);
    ctx.lineTo(16, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing angry eyes
    ctx.fillStyle = '#FFF7D6';
    ctx.beginPath();
    ctx.moveTo(-14, -6);
    ctx.lineTo(-3, -2);
    ctx.lineTo(-14, 2);
    ctx.closePath();
    ctx.moveTo(14, -6);
    ctx.lineTo(3, -2);
    ctx.lineTo(14, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1A202E';
    rr(ctx, -12, 8, 24, 7, 3);
    ctx.fill();
  } else if (type === 'group_chat_hydra') {
    ctx.translate(cx, cy + 4);
    // Three swaying message-bubble heads!
    const offsets = [
      { x: -20, y: -12, c: '#3B6FB6', ph: 0 },
      { x: 20, y: -12, c: '#1F9D8F', ph: 2.1 },
      { x: 0, y: -24, c: '#E85D3F', ph: 4.2 },
    ];
    for (const h of offsets) {
      const sx = h.x + Math.sin(time * 5 + h.ph) * 4;
      const sy = h.y + Math.cos(time * 4 + h.ph) * 3;
      // Neck
      ctx.strokeStyle = outline;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(sx * 0.5, sy + 14, sx, sy);
      ctx.stroke();
      ctx.strokeStyle = h.c;
      ctx.lineWidth = 4.5;
      ctx.stroke();
    }
    // Base cluster
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.fillStyle = '#2B4068';
    ctx.beginPath();
    ctx.ellipse(0, 14, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Heads
    for (const h of offsets) {
      const sx = h.x + Math.sin(time * 5 + h.ph) * 4;
      const sy = h.y + Math.cos(time * 4 + h.ph) * 3;
      ctx.fillStyle = attackTelegraph ? '#F7C948' : h.c;
      rr(ctx, sx - 12, sy - 9, 24, 18, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx - 4, sy - 1, 2.2, 0, Math.PI * 2);
      ctx.arc(sx + 4, sy - 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (hitFlash) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillRect(0, 0, size, size);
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
  if (isClone) ctx.globalAlpha = 0.72;

  const cx = size * 0.5;
  const cy = size * 0.54;
  const outline = '#161C29';
  const warn = telegraph !== 'none';

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.2;

  // Massive boss shadow
  ctx.fillStyle = warn ? 'rgba(214, 69, 80, 0.34)' : 'rgba(18, 24, 38, 0.3)';
  ctx.beginPath();
  ctx.ellipse(cx, size * 0.85, size * 0.31, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  const hover = Math.sin(time * 4.5) * 6;
  ctx.translate(cx, cy + hover);

  if (bossId === 'cancelled_trip') {
    // === SIGNATURE BOSS: THE CANCELLED TRIP ===
    // Orbiting location pins!
    for (let i = 0; i < 3; i++) {
      const a = time * 2.2 + (i * Math.PI * 2) / 3;
      const px = Math.cos(a) * 76;
      const py = Math.sin(a) * 28 - 10;
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = i % 2 === 0 ? '#E85D3F' : '#1F9D8F';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.bezierCurveTo(-11, -2, -11, -15, 0, -15);
      ctx.bezierCurveTo(11, -15, 11, -2, 0, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF9F0';
      ctx.beginPath();
      ctx.arc(0, -6, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Flapping boarding-pass wings
    const flap = Math.sin(time * 8) * 0.25;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 50, -14);
      ctx.rotate(s * (-0.28 + flap));
      ctx.fillStyle = '#F5EFE2';
      rr(ctx, s === -1 ? -40 : 0, -18, 40, 30, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1F9D8F';
      ctx.fillRect(s === -1 ? -34 : 6, -12, 28, 7);
      ctx.fillStyle = '#E85D3F';
      ctx.fillRect(s === -1 ? -34 : 6, -1, 18, 4);
      ctx.restore();
    }

    // Rolling luggage wheel feet
    const wheelSpin = time * 6;
    for (const wx of [-32, 32]) {
      ctx.fillStyle = '#2B3447';
      ctx.beginPath();
      ctx.arc(wx, 48, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#9BA5B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(wheelSpin) * 6, 48 + Math.sin(wheelSpin) * 6);
      ctx.lineTo(wx - Math.cos(wheelSpin) * 6, 48 - Math.sin(wheelSpin) * 6);
      ctx.stroke();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.2;
    }

    // Extending suitcase handle (looks like angry crown!)
    ctx.strokeStyle = outline;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(-22, -46);
    ctx.lineTo(-22, -68);
    ctx.lineTo(22, -68);
    ctx.lineTo(22, -46);
    ctx.stroke();
    ctx.strokeStyle = '#C9D1DC';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.2;

    // Main suitcase creature body (teal tropical travel case bursting open!)
    ctx.fillStyle = warn ? '#E85D3F' : '#1F7A8C';
    rr(ctx, -54, -46, 108, 92, 18);
    ctx.fill();
    ctx.stroke();

    // Leather harness straps
    ctx.fillStyle = '#BA6A2C';
    ctx.fillRect(-34, -46, 14, 92);
    ctx.fillRect(20, -46, 14, 92);
    ctx.strokeRect(-34, -46, 14, 92);
    ctx.strokeRect(20, -46, 14, 92);
    // Gold buckles
    ctx.fillStyle = '#F4B942';
    ctx.fillRect(-36, -6, 18, 12);
    ctx.fillRect(18, -6, 18, 12);
    ctx.strokeRect(-36, -6, 18, 12);
    ctx.strokeRect(18, -6, 18, 12);

    // Expressive bulging map sticker + grumpy eyes
    ctx.fillStyle = '#FFF9E8';
    ctx.save();
    ctx.rotate(-0.08);
    rr(ctx, -18, -36, 36, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D64550';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOA?', 0, -24);
    ctx.restore();

    // Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-18, 6, 10, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(18, 6, 10, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(-16, 7, 4.5, 0, Math.PI * 2);
    ctx.arc(16, 7, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Slanted brows
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-29, -8);
    ctx.lineTo(-9, -2);
    ctx.moveTo(29, -8);
    ctx.lineTo(9, -2);
    ctx.stroke();
    ctx.lineWidth = 3.2;

    // Jagged grinning zipper mouth
    ctx.fillStyle = '#1D2433';
    rr(ctx, -20, 22, 40, 14, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7C948';
    for (let tx = -14; tx <= 14; tx += 7) {
      ctx.fillRect(tx - 2, 23, 4, 6);
    }

    // Blinking stamp
    if (warn || Math.sin(time * 5) > 0.2) {
      ctx.save();
      ctx.translate(36, -34);
      ctx.rotate(0.28);
      ctx.fillStyle = '#D64550';
      rr(ctx, -26, -10, 52, 19, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 8.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(telegraph === 'slam' ? 'CANCEL!' : 'PENDING', 0, 0);
      ctx.restore();
    }
  } else if (bossId === 'ping_swarm_captain') {
    // Orbiting mini bells
    for (let i = 0; i < 4; i++) {
      const a = time * 2.8 + (i * Math.PI) / 2;
      ctx.fillStyle = '#E85D3F';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 66, Math.sin(a) * 24, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Giant golden bell commander
    ctx.fillStyle = warn ? '#FF6B4A' : '#F0A202';
    ctx.beginPath();
    ctx.moveTo(-48, 36);
    ctx.quadraticCurveTo(-52, -48, 0, -56);
    ctx.quadraticCurveTo(52, -48, 48, 36);
    ctx.lineTo(56, 46);
    ctx.lineTo(-56, 46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Red 99+ shield badge
    ctx.fillStyle = '#D64550';
    ctx.beginPath();
    ctx.arc(36, -34, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('99+', 36, -33);
    // Angry face
    ctx.fillStyle = '#161C29';
    rr(ctx, -26, -12, 16, 16, 5);
    rr(ctx, 10, -12, 16, 16, 5);
    ctx.fill();
    ctx.fillStyle = '#FFF5CC';
    ctx.beginPath();
    ctx.arc(-18, -5, 4, 0, Math.PI * 2);
    ctx.arc(18, -5, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (bossId === 'scroll_slime_king') {
    const sq = Math.sin(time * 4) * 0.06;
    ctx.scale(1 + sq, 1 - sq);
    ctx.fillStyle = warn ? '#A46BFF' : '#6D4FD1';
    ctx.beginPath();
    ctx.moveTo(-64, 42);
    ctx.bezierCurveTo(-70, -48, 70, -48, 64, 42);
    ctx.bezierCurveTo(45, 58, -45, 58, -64, 42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crown
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.moveTo(-26, -36);
    ctx.lineTo(-32, -62);
    ctx.lineTo(-10, -46);
    ctx.lineTo(0, -68);
    ctx.lineTo(10, -46);
    ctx.lineTo(32, -62);
    ctx.lineTo(26, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Feed screen visor
    ctx.fillStyle = '#141126';
    rr(ctx, -38, -18, 76, 42, 10);
    ctx.fill();
    ctx.stroke();
    const scrollOff = (time * 36) % 24;
    ctx.fillStyle = '#43E0C6';
    ctx.fillRect(-28, -10 + scrollOff * 0.5, 56, 7);
    ctx.fillStyle = '#FF6D9B';
    ctx.fillRect(-28, 4, 42, 7);
  } else if (bossId === 'group_chat_hydra_boss') {
    const heads = [
      { x: -46, y: -22, c: '#3B6FB6', ph: 0 },
      { x: 46, y: -22, c: '#1F9D8F', ph: 2.1 },
      { x: 0, y: -50, c: '#E85D3F', ph: 4.1 },
    ];
    for (const h of heads) {
      const sx = h.x + Math.sin(time * 4.5 + h.ph) * 8;
      const sy = h.y + Math.cos(time * 4 + h.ph) * 6;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(0, 30);
      ctx.quadraticCurveTo(sx * 0.5, sy + 28, sx, sy);
      ctx.stroke();
      ctx.strokeStyle = h.c;
      ctx.lineWidth = 11;
      ctx.stroke();
    }
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.2;
    ctx.fillStyle = '#253864';
    ctx.beginPath();
    ctx.ellipse(0, 36, 48, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (const h of heads) {
      const sx = h.x + Math.sin(time * 4.5 + h.ph) * 8;
      const sy = h.y + Math.cos(time * 4 + h.ph) * 6;
      ctx.fillStyle = warn ? '#F7C948' : h.c;
      rr(ctx, sx - 25, sy - 18, 50, 36, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx - 9, sy - 2, 5, 0, Math.PI * 2);
      ctx.arc(sx + 9, sy - 2, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.arc(sx - 9, sy - 2, 2.3, 0, Math.PI * 2);
      ctx.arc(sx + 9, sy - 2, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // === FINAL BOSS: THE NOTIFICATION OVERLORD ===
    const p2 = phase >= 2;
    // Orbiting notification storm rings
    for (let i = 0; i < 6; i++) {
      const a = time * (p2 ? 3.2 : 2) + (i * Math.PI * 2) / 6;
      ctx.fillStyle = i % 3 === 0 ? '#D64550' : i % 3 === 1 ? '#F0A202' : '#1F9D8F';
      rr(ctx, Math.cos(a) * 76 - 13, Math.sin(a) * 32 - 11, 26, 22, 7);
      ctx.fill();
      ctx.stroke();
    }
    // Sweeping dark-coral cape wings
    ctx.fillStyle = p2 ? '#9E1F32' : '#2E2A4A';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(-82, -16 + Math.sin(time * 7) * 10);
    ctx.lineTo(-64, 48);
    ctx.lineTo(0, 34);
    ctx.lineTo(64, 48);
    ctx.lineTo(82, -16 - Math.sin(time * 7) * 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored monolith torso (cracked phone core!)
    ctx.fillStyle = p2 ? '#C93246' : '#1E2538';
    rr(ctx, -44, -52, 88, 96, 18);
    ctx.fill();
    ctx.stroke();
    // Glowing chest screen
    ctx.fillStyle = warn ? '#FF758F' : '#E85D3F';
    rr(ctx, -30, -28, 60, 48, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF9F0';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('99+', 0, -4);

    // Overlord Crown
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.moveTo(-36, -52);
    ctx.lineTo(-42, -78);
    ctx.lineTo(-16, -60);
    ctx.lineTo(0, -86);
    ctx.lineTo(16, -60);
    ctx.lineTo(42, -78);
    ctx.lineTo(36, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Piercing eyes
    ctx.fillStyle = '#FFF8C4';
    ctx.beginPath();
    ctx.moveTo(-26, -40);
    ctx.lineTo(-8, -33);
    ctx.lineTo(-24, -30);
    ctx.closePath();
    ctx.moveTo(26, -40);
    ctx.lineTo(8, -33);
    ctx.lineTo(24, -30);
    ctx.closePath();
    ctx.fill();
  }

  if (hitFlash) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillRect(-size, -size, size * 2, size * 2);
  }

  ctx.restore();
}
