import type { CharacterVisualState } from '../../types/game';

/**
 * PINGBOUND Shared Illustrated 2.5D Character Rig (Studio Polish Edition)
 * Single source of truth used identically by BOTH CharacterSelect live previews
 * and the in-world Phaser 3 Player CanvasTexture.
 *
 * Original distinct protagonists with refined ~2.8-head indie proportions:
 * - Aarav ('boy'): Teal varsity hoodie, cream raglan sleeves, ribbed cuffs, kangaroo
 *   pocket, drawstrings w/ aglets, slate joggers, coral low-top sneakers, amber
 *   university backpack w/ pins, sculpted dark swept hair & Focus Stylus.
 * - Diya ('girl'): Cropped indigo denim jacket w/ brass buttons & lapel stitching,
 *   cream tee, dusty-coral scarf w/ fluttering tail, teal box-pleated culottes,
 *   striped crew socks, rose-coral sneakers, coral-gold satchel backpack, layered
 *   chestnut hair w/ bouncy high ponytail, side locks & golden clip.
 */

interface Palette {
  skin: string;
  skinShade: string;
  skinRim: string;
  blush: string;
  iris: string;
  hair: string;
  hairMid: string;
  hairHi: string;
  hairShadow: string;
  topMain: string;
  topLight: string;
  topShade: string;
  topAccent: string;
  sleeve: string;
  sleeveShade: string;
  bottom: string;
  bottomShade: string;
  shoe: string;
  shoeShade: string;
  shoeSole: string;
  bag: string;
  bagLight: string;
  bagShade: string;
  bagStrap: string;
  stylusGlow: string;
  stylusCore: string;
  metal: string;
  outline: string;
}

const PALETTES: Record<'boy' | 'girl', Palette> = {
  boy: {
    skin: '#F4C8A5',
    skinShade: '#D99E76',
    skinRim: '#FFE4CE',
    blush: 'rgba(230, 92, 62, 0.28)',
    iris: '#2B2320',
    hair: '#22283A',
    hairMid: '#313B55',
    hairHi: '#566487',
    hairShadow: '#141824',
    topMain: '#1E7A8C',
    topLight: '#2FA0B5',
    topShade: '#13525F',
    topAccent: '#F6EFE1',
    sleeve: '#F4ECE0',
    sleeveShade: '#D8CEBD',
    bottom: '#2B3549',
    bottomShade: '#1B2230',
    shoe: '#E85D3F',
    shoeShade: '#BE4128',
    shoeSole: '#FFF9F0',
    bag: '#E69B2B',
    bagLight: '#F7BE59',
    bagShade: '#B67213',
    bagStrap: '#5E3F21',
    stylusGlow: '#3FD8C9',
    stylusCore: '#D9FFFA',
    metal: '#E2E6EE',
    outline: '#1A202D',
  },
  girl: {
    skin: '#F7CEA9',
    skinShade: '#DD9F79',
    skinRim: '#FFE8D4',
    blush: 'rgba(224, 82, 123, 0.30)',
    iris: '#4A2F22',
    hair: '#4D2D21',
    hairMid: '#6E402E',
    hairHi: '#A1654C',
    hairShadow: '#2E1911',
    topMain: '#38528C',
    topLight: '#506FB3',
    topShade: '#243661',
    topAccent: '#FAF3E7',
    sleeve: '#415E9E',
    sleeveShade: '#2B4173',
    bottom: '#1D788A',
    bottomShade: '#13515E',
    shoe: '#E0527B',
    shoeShade: '#B5385D',
    shoeSole: '#FFF9F0',
    bag: '#E55B3D',
    bagLight: '#F78368',
    bagShade: '#B23A20',
    bagStrap: '#F0A202',
    stylusGlow: '#F7C948',
    stylusCore: '#FFFCE0',
    metal: '#F2C14E',
    outline: '#1A202D',
  },
};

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

export function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: CharacterVisualState,
  scale = 1
): void {
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  const pal = PALETTES[state.character];
  const t = state.time;
  const cx = width * 0.5;
  const footY = height * 0.86;

  // Normalize facing into smooth 8-direction cues
  const ang = state.facingAngle;
  const cosA = Math.cos(ang);
  const sinA = Math.sin(ang);
  const isBack = sinA < -0.34;
  const isFront = sinA > 0.28;
  const flipX = cosA < -0.15 ? -1 : 1;
  const sideFactor = Math.min(1, Math.abs(cosA));
  const facingOffsetX = cosA * 3.8;

  // Animation kinematics
  const isMoving = state.animState === 'walk' || state.animState === 'run';
  const isRun = state.animState === 'run';
  const moveFreq = isRun ? 14.2 : 9.4;
  const strideAmp = isRun ? 1.05 : state.animState === 'walk' ? 0.68 : 0;
  const phase = t * moveFreq;
  const leftSwing = Math.sin(phase) * strideAmp;
  const rightSwing = -leftSwing;
  const breath = Math.sin(t * 2.9) * (isMoving ? 0.55 : 1.55);

  let bobY = isMoving ? -Math.abs(Math.cos(phase)) * (isRun ? 6.8 : 3.9) : breath;
  let leanX = isMoving ? cosA * (isRun ? 7.5 : 3.2) : 0;
  let tilt = isMoving ? cosA * (isRun ? 0.145 : 0.06) : 0;
  let squashX = 1;
  let squashY = 1;
  let armRaiseL = 0;
  let armRaiseR = 0;
  let attackThrust = 0;
  let defeatRot = 0;

  // Expression state mapping (all 10 required expressions!)
  type Expr =
    | 'neutral'
    | 'happy'
    | 'confident'
    | 'focused'
    | 'attack'
    | 'surprised'
    | 'hit'
    | 'worried'
    | 'victory'
    | 'defeat';
  let expr: Expr = 'confident';
  if (state.animState === 'idle') expr = Math.sin(t * 0.6) > 0.45 ? 'happy' : 'neutral';
  else if (state.animState === 'idle_alt') expr = 'confident';
  else if (state.animState === 'walk' || state.animState === 'run') expr = isRun ? 'focused' : 'neutral';
  else if (state.animState === 'attack' || state.animState === 'special') expr = 'attack';
  else if (state.animState === 'dash') expr = 'focused';
  else if (state.animState === 'hit') expr = 'hit';
  else if (state.animState === 'knockback') expr = 'surprised';
  else if (state.animState === 'boss_brace') expr = 'worried';
  else if (state.animState === 'collect' || state.animState === 'victory') expr = 'victory';
  else if (state.animState === 'defeat') expr = 'defeat';

  if (state.animState === 'idle_alt') {
    tilt = Math.sin(t * 2.0) * 0.065;
    bobY -= Math.abs(Math.sin(t * 2.3)) * 1.4;
  } else if (state.animState === 'dash') {
    const p = state.animProgress;
    leanX = cosA * 12;
    tilt = cosA * 0.29;
    squashX = 1.18;
    squashY = 0.85;
    bobY -= 6 * Math.sin(p * Math.PI);
  } else if (state.animState === 'attack' || state.animState === 'special') {
    const p = state.animProgress;
    let leadRaise = 0;
    if (p < 0.26) {
      const k = p / 0.26;
      tilt = -cosA * 0.13 * k;
      squashX = 0.93;
      squashY = 1.07;
      leadRaise = -0.55 * k;
    } else if (p < 0.64) {
      const k = (p - 0.26) / 0.38;
      attackThrust = Math.sin(k * Math.PI);
      tilt = cosA * 0.19 * attackThrust;
      squashX = 1.09;
      squashY = 0.93;
      leadRaise = 1.05;
    } else {
      const k = 1 - (p - 0.64) / 0.36;
      attackThrust = k * 0.32;
      leadRaise = k * 0.4;
    }
    if (flipX < 0) armRaiseL = leadRaise;
    else armRaiseR = leadRaise;
    if (state.animState === 'special') {
      bobY -= 4.5 * Math.sin(p * Math.PI);
      armRaiseL = 1.0 * Math.sin(p * Math.PI);
      armRaiseR = 1.0 * Math.sin(p * Math.PI);
    }
  } else if (state.animState === 'hit' || state.animState === 'knockback') {
    const p = state.animProgress;
    tilt = -flipX * (state.animState === 'knockback' ? 0.34 : 0.19) * (1 - p);
    leanX = -flipX * (state.animState === 'knockback' ? 10 : 4.5) * (1 - p);
    squashX = 1.11;
    squashY = 0.89;
  } else if (state.animState === 'collect') {
    const p = state.animProgress;
    bobY -= 9 * Math.sin(p * Math.PI);
    armRaiseL = 1.25 * Math.sin(p * Math.PI);
    armRaiseR = 1.25 * Math.sin(p * Math.PI);
    squashX = 0.96 + 0.08 * Math.sin(p * Math.PI);
    squashY = 1.04 - 0.06 * Math.sin(p * Math.PI);
  } else if (state.animState === 'victory') {
    const hop = Math.abs(Math.sin(t * 6.5));
    bobY = -hop * 12.5;
    armRaiseL = 1.38 + Math.sin(t * 8) * 0.14;
    armRaiseR = 1.38 - Math.sin(t * 8) * 0.14;
    tilt = Math.sin(t * 4) * 0.075;
    squashX = hop < 0.15 ? 1.1 : 0.96;
    squashY = hop < 0.15 ? 0.9 : 1.05;
  } else if (state.animState === 'defeat') {
    const p = Math.min(1, state.animProgress);
    const eased = 1 - Math.pow(1 - p, 2);
    defeatRot = flipX * eased * 1.22;
    bobY = eased * 9;
  } else if (state.animState === 'boss_brace') {
    bobY = Math.sin(t * 6.5) * 1.3;
    squashX = 1.07;
    squashY = 0.93;
    armRaiseL = 0.5;
    armRaiseR = 0.6;
  }

  // Ground contact shadow (warm-tinted soft ellipse grounded cleanly under sneakers)
  ctx.save();
  const shadowScale = Math.max(0.65, 1 + bobY / 42);
  ctx.fillStyle = state.flowActive
    ? 'rgba(240, 162, 2, 0.34)'
    : 'rgba(18, 24, 38, 0.30)';
  ctx.beginPath();
  ctx.ellipse(cx, footY + 2.5 * scale, 21 * scale * shadowScale, 7 * scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Subtle foot dust puffs when running
  if (isRun && Math.abs(leftSwing) > 0.7) {
    ctx.save();
    ctx.fillStyle = 'rgba(245, 236, 218, 0.55)';
    const dx = -cosA * 14 * scale;
    ctx.beginPath();
    ctx.arc(cx + dx, footY - 1 * scale, 4 * scale, 0, Math.PI * 2);
    ctx.arc(cx + dx * 1.45, footY - 4 * scale, 2.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Flow State / Speed Boost ground ring
  if (state.flowActive || state.speedBoostActive) {
    ctx.save();
    const auraColor = state.flowActive ? '244, 185, 66' : '63, 216, 201';
    const pulse = 1 + Math.sin(t * 9) * 0.08;
    ctx.strokeStyle = `rgba(${auraColor}, 0.85)`;
    ctx.lineWidth = 2.6 * scale;
    ctx.beginPath();
    ctx.ellipse(cx, footY + 1 * scale, 26 * scale * pulse, 9.5 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Rising spark motes
    for (let i = 0; i < 4; i++) {
      const a = t * 3.8 + (i * Math.PI) / 2;
      const mx = cx + Math.cos(a) * 24 * scale;
      const my = footY - ((t * 48 + i * 22) % 68) * scale;
      ctx.fillStyle = `rgba(${auraColor}, ${0.85 - ((t * 48 + i * 22) % 68) / 85})`;
      ctx.beginPath();
      ctx.arc(mx, my, 2.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Dash speed afterimage trails & directional lines
  if (state.animState === 'dash') {
    for (let i = 1; i <= 3; i++) {
      ctx.save();
      ctx.globalAlpha = 0.28 - i * 0.07;
      ctx.fillStyle = pal.stylusGlow;
      ctx.translate(cx - cosA * i * 14 * scale, footY - 38 * scale - sinA * i * 7 * scale);
      ctx.beginPath();
      ctx.ellipse(0, 0, (17 - i * 2) * scale, (29 - i * 3) * scale, cosA * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Victory mini confetti sparkles
  if (state.animState === 'victory') {
    const conf = ['#F4B942', '#E85D3F', '#3FD8C9', '#E0527B'];
    for (let i = 0; i < 6; i++) {
      const a = t * 2.2 + (i * Math.PI * 2) / 6;
      const rx = cx + Math.cos(a) * (30 + Math.sin(t * 5 + i) * 5) * scale;
      const ry = footY - 58 * scale + Math.sin(a * 1.4) * 18 * scale;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(t * 5 + i);
      ctx.fillStyle = conf[i % conf.length];
      ctx.fillRect(-2.6 * scale, -1.6 * scale, 5.2 * scale, 3.2 * scale);
      ctx.restore();
    }
  }

  // Transform root for articulated body
  ctx.save();
  ctx.translate(cx + leanX * scale, footY + bobY * scale);
  ctx.rotate(defeatRot + tilt);
  ctx.scale(squashX * scale, squashY * scale);

  const lineW = 2.15;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = lineW;

  const bagSwing = isMoving ? Math.sin(phase + 0.7) * (isRun ? 3.8 : 2.1) : Math.sin(t * 2.9) * 0.85;
  const hairSway = Math.sin(t * (isRun ? 13 : 3.2) - 0.5) * (isRun ? 6.5 : 2.6);

  // ---- BACK LAYER: Backpack peek + Diya's ponytail when facing forward ----
  if (!isBack) {
    ctx.save();
    ctx.translate(-facingOffsetX * 1.15, -36 + bagSwing * 0.55);
    ctx.fillStyle = pal.bagShade;
    rr(ctx, -17.5, -15, 35, 29, 9.5);
    ctx.fill();
    ctx.stroke();
    // Side water bottle / pocket hint
    ctx.fillStyle = pal.metal;
    rr(ctx, flipX > 0 ? -20 : 14, -4, 6, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (state.character === 'girl') {
      // Flowing layered ponytail behind head/shoulder
      ctx.save();
      ctx.translate(-facingOffsetX * 0.7 - flipX * 5, -67 + bagSwing * 0.45);
      const grad = ctx.createLinearGradient(0, 0, -flipX * 18, 30);
      grad.addColorStop(0, pal.hairMid);
      grad.addColorStop(1, pal.hairShadow);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.bezierCurveTo(-flipX * 15 + hairSway, 0, -flipX * 22 + hairSway * 1.2, 18, -flipX * 10 + hairSway * 1.35, 31);
      ctx.bezierCurveTo(-flipX * 3 + hairSway * 0.9, 25, flipX * 4 + hairSway * 0.5, 13, flipX * 4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Strand highlight
      ctx.strokeStyle = pal.hairHi;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-flipX * 3, 2);
      ctx.quadraticCurveTo(-flipX * 12 + hairSway * 0.7, 13, -flipX * 7 + hairSway, 23);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---- LEGS & DETAILED SNEAKERS ----
  const drawLeg = (hipX: number, swing: number, isLeft: boolean) => {
    const legLift = Math.max(0, swing) * 5.2;
    const footOffsetX = sideFactor > 0.45 ? swing * 12.5 : 0;
    const footOffsetY = isFront || isBack ? swing * 5.8 : -legLift;

    ctx.save();
    ctx.translate(hipX, -20);

    if (state.character === 'boy') {
      // Tapered slate joggers w/ cuff
      const legGrad = ctx.createLinearGradient(-5, 0, 6, 0);
      legGrad.addColorStop(0, isLeft ? pal.bottom : pal.bottomShade);
      legGrad.addColorStop(1, pal.bottomShade);
      ctx.fillStyle = legGrad;
      rr(ctx, -5.5 + footOffsetX * 0.35, 0, 11, 15 + footOffsetY * 0.5, 4);
      ctx.fill();
      ctx.stroke();
      // Elastic ankle cuff
      ctx.fillStyle = pal.bottomShade;
      rr(ctx, -5.2 + footOffsetX * 0.5, 11.5 + footOffsetY * 0.42, 10.4, 4, 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Leg + striped crew sock
      ctx.fillStyle = pal.skin;
      rr(ctx, -3.9 + footOffsetX * 0.35, 0, 7.8, 13 + footOffsetY * 0.5, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF9F0';
      rr(ctx, -4.3 + footOffsetX * 0.45, 9 + footOffsetY * 0.4, 8.6, 6.2, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.shoe;
      ctx.fillRect(-3.6 + footOffsetX * 0.45, 10.5 + footOffsetY * 0.4, 7.2, 1.5);
    }

    // Court Sneaker with sole, toe cap & lace stripes
    ctx.translate(footOffsetX * 0.7, 14.5 + footOffsetY * 0.68);
    ctx.fillStyle = pal.shoe;
    rr(ctx, -6.8, -2.5, 14.2, 8.5, 4.2);
    ctx.fill();
    ctx.stroke();
    // Side heel shade
    ctx.fillStyle = pal.shoeShade;
    ctx.fillRect(-5.8, -1.5, 4.2, 4.2);
    // White rubber toe cap
    ctx.fillStyle = pal.shoeSole;
    ctx.beginPath();
    ctx.arc(flipX > 0 ? 4.8 : -4.4, 1.8, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Thick sole
    ctx.fillStyle = pal.shoeSole;
    rr(ctx, -6.5, 3.2, 13.8, 3.0, 1.5);
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Lace accent lines
    ctx.strokeStyle = '#FFF9F0';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-1.5, -0.5);
    ctx.lineTo(1.5, -0.5);
    ctx.moveTo(-2.0, 1.5);
    ctx.lineTo(1.0, 1.5);
    ctx.stroke();
    ctx.restore();
  };

  drawLeg(-6.8, leftSwing, true);
  drawLeg(6.8, rightSwing, false);

  // Diya box-pleated culottes skirt
  if (state.character === 'girl') {
    ctx.save();
    const skGrad = ctx.createLinearGradient(-15, -26, 15, -12);
    skGrad.addColorStop(0, pal.bottom);
    skGrad.addColorStop(1, pal.bottomShade);
    ctx.fillStyle = skGrad;
    ctx.beginPath();
    ctx.moveTo(-12.5, -26);
    ctx.lineTo(12.5, -26);
    ctx.lineTo(16.8, -12.5);
    ctx.lineTo(-16.8, -12.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Crisp pleat shadow creases
    ctx.strokeStyle = pal.bottomShade;
    ctx.lineWidth = 1.7;
    for (const px of [-8, -2.5, 2.5, 8]) {
      ctx.beginPath();
      ctx.moveTo(px * 0.8, -25);
      ctx.lineTo(px, -13);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- ARMS & ARTICULATED HANDS ----
  const drawArm = (side: -1 | 1, swing: number, raise: number, holdStylus: boolean) => {
    ctx.save();
    ctx.translate(side * 14.2, -45);
    const armAngle = side * 0.14 + swing * 0.34 - side * raise * 1.48;
    ctx.rotate(armAngle);

    // Sleeve gradient
    const slGrad = ctx.createLinearGradient(-5, 0, 5, 0);
    slGrad.addColorStop(0, pal.sleeve);
    slGrad.addColorStop(1, pal.sleeveShade);
    ctx.fillStyle = slGrad;
    rr(ctx, -4.8, 0, 9.6, 18.5, 4.8);
    ctx.fill();
    ctx.stroke();

    // Ribbed cuff
    ctx.fillStyle = state.character === 'boy' ? pal.topMain : pal.topLight;
    rr(ctx, -5.0, 14.8, 10, 4.2, 2);
    ctx.fill();
    ctx.stroke();

    // Hand with subtle thumb silhouette
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(0, 20.5, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-side * 3.1, 19.6, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Detailed Focus Stylus (glowing energy pen!)
    if (holdStylus && (attackThrust > 0.04 || state.animState === 'boss_brace' || state.flowActive)) {
      ctx.save();
      ctx.translate(0, 21.5);
      ctx.rotate(side * -0.45);
      ctx.fillStyle = pal.outline;
      rr(ctx, -2.1, -3, 4.2, 18, 2);
      ctx.fill();
      ctx.fillStyle = pal.metal;
      ctx.fillRect(-1.8, 11, 3.6, 3.5);
      // Glowing stylus nib + subtle aura
      const nibR = 4.6 + attackThrust * 3.0;
      ctx.fillStyle = pal.stylusGlow;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(0, 18, nibR * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.stylusGlow;
      ctx.beginPath();
      ctx.arc(0, 18, nibR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.stylusCore;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };

  drawArm(-1, rightSwing * 0.9, armRaiseL, flipX < 0);

  // ---- TORSO (Richly detailed clothing!) ----
  ctx.save();
  const bodyGrad = ctx.createLinearGradient(-14, -49, 14, -20);
  bodyGrad.addColorStop(0, pal.topLight);
  bodyGrad.addColorStop(0.55, pal.topMain);
  bodyGrad.addColorStop(1, pal.topShade);
  ctx.fillStyle = bodyGrad;
  rr(ctx, -14.2, -49, 28.4, 29, 9.5);
  ctx.fill();
  ctx.stroke();

  if (!isBack) {
    if (state.character === 'boy') {
      // Varsity cream center placket + ribbed bottom hem
      ctx.fillStyle = pal.topAccent;
      rr(ctx, -4.4, -48, 8.8, 25.5, 2.5);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Kangaroo pocket seam
      ctx.strokeStyle = pal.topShade;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10.5, -31);
      ctx.lineTo(-5.5, -24.5);
      ctx.lineTo(5.5, -24.5);
      ctx.lineTo(10.5, -31);
      ctx.stroke();
      // Hoodie collar + drawstrings w/ metal aglets
      ctx.fillStyle = pal.topShade;
      ctx.beginPath();
      ctx.ellipse(0, -47, 9.5, 4.2, 0, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = pal.topAccent;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-3.2, -46);
      ctx.quadraticCurveTo(-4.2, -39, -3.5, -33);
      ctx.moveTo(3.2, -46);
      ctx.quadraticCurveTo(4.2, -39, 3.5, -33);
      ctx.stroke();
      ctx.fillStyle = pal.metal;
      ctx.fillRect(-4.3, -33.5, 1.8, 3);
      ctx.fillRect(2.5, -33.5, 1.8, 3);
      // Small varsity "P" crest badge
      ctx.fillStyle = '#F4B942';
      ctx.beginPath();
      ctx.arc(8.5, -40, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Waistband rib
      ctx.fillStyle = pal.topAccent;
      rr(ctx, -13.5, -24, 27, 4.2, 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Cream inner top
      ctx.fillStyle = pal.topAccent;
      rr(ctx, -5.8, -48, 11.6, 26, 3);
      ctx.fill();
      // Denim jacket lapel stitching + brass buttons + chest pocket
      ctx.strokeStyle = '#7FA0DB';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(-6.2, -46);
      ctx.lineTo(-6.2, -23);
      ctx.moveTo(6.2, -46);
      ctx.lineTo(6.2, -23);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.metal;
      for (const by of [-38, -32, -26]) {
        ctx.beginPath();
        ctx.arc(-8.2, by, 1.6, 0, Math.PI * 2);
        ctx.arc(8.2, by, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Dusty-coral knit scarf collar + fluttering loose tail!
      const scarfWave = Math.sin(t * (isRun ? 11 : 3.2)) * (isRun ? 5 : 2);
      ctx.fillStyle = '#E0527B';
      rr(ctx, -11.5, -50, 23, 7, 3.5);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(4, -44);
      ctx.quadraticCurveTo(8 + scarfWave, -37, 6 + scarfWave * 1.1, -30);
      ctx.lineTo(1 + scarfWave * 0.9, -31);
      ctx.quadraticCurveTo(2 + scarfWave * 0.5, -38, -1, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Backpack shoulder straps + brass adjusters
    ctx.strokeStyle = pal.bagStrap;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-9.8, -48);
    ctx.lineTo(-8.8, -26);
    ctx.moveTo(9.8, -48);
    ctx.lineTo(8.8, -26);
    ctx.stroke();
    ctx.fillStyle = pal.metal;
    ctx.fillRect(-10.5, -31, 3.6, 2.5);
    ctx.fillRect(6.9, -31, 3.6, 2.5);
  } else {
    // Detailed full BACKPACK view when walking away!
    ctx.save();
    ctx.translate(0, -36 + bagSwing * 0.55);
    const bpGrad = ctx.createLinearGradient(-14, -14, 14, 14);
    bpGrad.addColorStop(0, pal.bagLight);
    bpGrad.addColorStop(0.6, pal.bag);
    bpGrad.addColorStop(1, pal.bagShade);
    ctx.fillStyle = bpGrad;
    rr(ctx, -14.5, -14, 29, 28, 8.5);
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.1;
    ctx.stroke();
    // Top grab loop
    ctx.beginPath();
    ctx.arc(0, -14, 4.2, Math.PI, 0);
    ctx.stroke();
    // Front zipped pouch
    ctx.fillStyle = pal.bagShade;
    rr(ctx, -10.5, 0, 21, 10.5, 4.2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = pal.metal;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, 2.5);
    ctx.lineTo(8, 2.5);
    ctx.stroke();
    // Enamel pin badge
    ctx.fillStyle = state.character === 'boy' ? '#3FD8C9' : '#F7C948';
    ctx.beginPath();
    ctx.arc(6.8, -6.5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  drawArm(1, leftSwing * 0.9, armRaiseR, flipX >= 0);

  // ---- SCULPTED HEAD & HAIR ----
  ctx.save();
  const headBob = isMoving ? Math.sin(phase) * 1.15 : breath * 0.4;
  ctx.translate(facingOffsetX * 0.35, -63.5 + headBob);

  // Neck shadow
  ctx.fillStyle = pal.skinShade;
  rr(ctx, -4.5, 11, 9, 6, 2);
  ctx.fill();

  // Ears w/ inner tone
  for (const es of [-1, 1]) {
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(es * 15.8, 1.2, 4.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal.skinShade;
    ctx.beginPath();
    ctx.arc(es * 15.4, 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head silhouette (slightly tapered chin — attractive anime/indie proportions!)
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.moveTo(-15.8, -2);
  ctx.bezierCurveTo(-16.2, -16, 16.2, -16, 15.8, -2);
  ctx.bezierCurveTo(15.6, 11.5, 7.5, 15.2, 0, 15.5);
  ctx.bezierCurveTo(-7.5, 15.2, -15.6, 11.5, -15.8, -2);
  ctx.closePath();
  ctx.fill();

  // Soft chin shade + top skin rim
  ctx.save();
  ctx.clip();
  ctx.fillStyle = pal.skinShade;
  ctx.fillRect(-17, 10.5, 34, 7);
  ctx.fillStyle = pal.skinRim;
  ctx.beginPath();
  ctx.ellipse(-6, -9, 7, 3.5, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = lineW;
  ctx.stroke();

  if (isBack) {
    // Rich back hair volume + layered rim highlight
    const hGrad = ctx.createLinearGradient(-14, -18, 14, 14);
    hGrad.addColorStop(0, pal.hairMid);
    hGrad.addColorStop(0.55, pal.hair);
    hGrad.addColorStop(1, pal.hairShadow);
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.ellipse(0, -1.5, 17.6, 16.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = pal.hairHi;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(0, -4, 11.5, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    if (state.character === 'girl') {
      // Golden scrunchy + flowing high ponytail
      ctx.fillStyle = '#F4B942';
      ctx.beginPath();
      ctx.ellipse(0, 2.5, 5.8, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.fillStyle = pal.hair;
      ctx.beginPath();
      ctx.moveTo(-5.2, 4);
      ctx.quadraticCurveTo(-10 + hairSway, 18, -3 + hairSway * 1.2, 27);
      ctx.quadraticCurveTo(4 + hairSway * 1.2, 27, 9 + hairSway, 16);
      ctx.quadraticCurveTo(6.5, 7, 5.2, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // ==== EXPRESSIVE FACE (10 expressions + iris + dual catchlights!) ====
    const eyeShiftX = cosA * 3.8;
    const isBlinking =
      expr !== 'defeat' &&
      expr !== 'hit' &&
      expr !== 'surprised' &&
      Math.sin(t * 1.32) > 0.982;
    const eyeY = 1.8;

    // Warm cheek blush
    ctx.fillStyle = pal.blush;
    ctx.beginPath();
    ctx.ellipse(-8.8 + eyeShiftX * 0.6, 6.4, 3.8, 1.9, 0, 0, Math.PI * 2);
    ctx.ellipse(8.8 + eyeShiftX * 0.6, 6.4, 3.8, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle nose dot/line
    ctx.strokeStyle = pal.skinShade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(eyeShiftX * 0.75, 4.2);
    ctx.lineTo(eyeShiftX * 0.75 + cosA * 1.0, 5.5);
    ctx.stroke();

    const eyePositions = [-5.8 + eyeShiftX, 5.8 + eyeShiftX];
    for (let i = 0; i < 2; i++) {
      const ex = eyePositions[i];
      if (expr === 'defeat') {
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ex - 2.7, eyeY - 2.2);
        ctx.lineTo(ex + 2.7, eyeY + 2.2);
        ctx.moveTo(ex + 2.7, eyeY - 2.2);
        ctx.lineTo(ex - 2.7, eyeY + 2.2);
        ctx.stroke();
      } else if (expr === 'victory') {
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(ex, eyeY + 1.8, 3.2, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
      } else if (isBlinking || expr === 'hit') {
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ex - 3.0, eyeY + (expr === 'hit' ? (i === 0 ? -1 : 1) : 0));
        ctx.lineTo(ex + 3.0, eyeY + (expr === 'hit' ? (i === 0 ? 1 : -1) : 0));
        ctx.stroke();
      } else {
        // Sclera
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 3.3, expr === 'surprised' ? 4.4 : 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Iris + pupil
        ctx.fillStyle = pal.iris;
        ctx.beginPath();
        ctx.ellipse(ex + cosA * 0.7, eyeY + 0.2, 2.35, 3.0, 0, 0, Math.PI * 2);
        ctx.fill();
        // Upper lash line (extra crisp flair for Diya!)
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = state.character === 'girl' ? 2.6 : 1.9;
        ctx.beginPath();
        ctx.arc(ex, eyeY, 3.35, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        // Dual glossy catchlights
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 0.8 + cosA * 0.3, eyeY - 1.2, 1.15, 0, Math.PI * 2);
        ctx.arc(ex + 1.0, eyeY + 1.0, 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Dynamic Eyebrows
    ctx.strokeStyle = pal.hairShadow;
    ctx.lineWidth = state.character === 'boy' ? 2.2 : 1.85;
    for (let i = 0; i < 2; i++) {
      const ex = eyePositions[i];
      let lift = 0;
      let browTilt = 0;
      if (expr === 'attack' || expr === 'focused') browTilt = i === 0 ? 1.8 : -1.8;
      else if (expr === 'worried' || expr === 'hit') browTilt = i === 0 ? -1.8 : 1.8;
      else if (expr === 'surprised') lift = -2.2;
      else if (expr === 'confident') browTilt = i === 0 ? 0.6 : -1.0;
      ctx.beginPath();
      ctx.moveTo(ex - 3.2, eyeY - 5.8 + lift - browTilt * 0.5);
      ctx.lineTo(ex + 3.2, eyeY - 5.8 + lift + browTilt * 0.5);
      ctx.stroke();
    }

    // Mouth expressions
    const mx = eyeShiftX * 0.6;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 1.95;
    if (expr === 'victory') {
      ctx.fillStyle = '#D94F5E';
      ctx.beginPath();
      ctx.arc(mx, 8.0, 3.9, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(mx - 2.4, 8.2, 4.8, 1.5);
    } else if (expr === 'surprised' || expr === 'hit') {
      ctx.fillStyle = pal.outline;
      ctx.beginPath();
      ctx.ellipse(mx, 9.2, 2.2, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === 'attack' || expr === 'worried') {
      ctx.beginPath();
      ctx.moveTo(mx - 3.0, 9.3);
      ctx.quadraticCurveTo(mx, 7.8, mx + 3.0, 9.3);
      ctx.stroke();
    } else if (expr === 'happy') {
      ctx.beginPath();
      ctx.arc(mx, 7.0, 3.8, Math.PI * 0.14, Math.PI * 0.86);
      ctx.stroke();
    } else if (expr === 'confident') {
      ctx.beginPath();
      ctx.moveTo(mx - 2.8, 8.4);
      ctx.quadraticCurveTo(mx + 1.0, 10.2, mx + 3.6, 7.2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(mx, 7.3, 3.1, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    }

    // ==== LAYERED SCULPTED HAIR (front) ====
    const hGrad = ctx.createLinearGradient(-15, -22, 15, 0);
    hGrad.addColorStop(0, pal.hairMid);
    hGrad.addColorStop(0.55, pal.hair);
    hGrad.addColorStop(1, pal.hairShadow);
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.05;

    if (state.character === 'boy') {
      // Swept athletic bangs + signature cowlick tuft
      ctx.beginPath();
      ctx.moveTo(-17, 1.5);
      ctx.bezierCurveTo(-18.5, -17, -4, -22.5, 7, -19);
      ctx.lineTo(14.5, -24);
      ctx.lineTo(13, -15);
      ctx.bezierCurveTo(19, -11, 18.5, -1, 16.5, 2.5);
      ctx.lineTo(12.5, -6.5);
      ctx.lineTo(8, -3.5);
      ctx.lineTo(2, -9.5);
      ctx.lineTo(-4.5, -2.5);
      ctx.lineTo(-10.5, -8.5);
      ctx.lineTo(-14.5, 1.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glossy crescent highlight
      ctx.strokeStyle = pal.hairHi;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-2, -11.5, 9.2, Math.PI * 1.15, Math.PI * 1.72);
      ctx.stroke();
    } else {
      // Layered side-swept chestnut fringe + cheek-framing locks + golden hair clip!
      ctx.beginPath();
      ctx.moveTo(-17.8, 6);
      ctx.bezierCurveTo(-19.5, -16, -8, -22.5, 6, -20.2);
      ctx.bezierCurveTo(18, -18, 20, -6, 17.8, 6.5);
      ctx.lineTo(14, 1);
      ctx.quadraticCurveTo(12, -8, 6, -6.5);
      ctx.quadraticCurveTo(-1, -10.5, -7, -5.2);
      ctx.quadraticCurveTo(-12.5, -6.5, -14.5, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden double barrette clip
      ctx.fillStyle = '#F4B942';
      rr(ctx, 6.2, -13, 8.2, 3.2, 1.6);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6.8, -8.8);
      ctx.lineTo(13.8, -8.2);
      ctx.strokeStyle = '#F4B942';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      // Specular hair sheen
      ctx.strokeStyle = pal.hairHi;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-1, -12, 9.5, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    }
  }

  ctx.restore(); // end head
  ctx.restore(); // end body

  // ---- FOLDED-PAPER HEXAGONAL MUTE SHIELD BARRIER ----
  if (state.shieldActive || state.animState === 'shield') {
    ctx.save();
    const shieldPulse = 1 + Math.sin(t * 7) * 0.04;
    const rad = 45 * scale * shieldPulse;
    const cyS = footY - 40 * scale;
    const rot = t * 0.9;

    // Translucent faceted origami hex panels
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = rot + (i * Math.PI * 2) / 6;
      const hx = cx + Math.cos(a) * rad;
      const hy = cyS + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(46, 196, 182, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 244, 234, 0.92)';
    ctx.lineWidth = 2.6 * scale;
    ctx.stroke();

    // Inner counter-rotating paper fold edge
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -rot * 0.6 + (i * Math.PI * 2) / 6;
      const hx = cx + Math.cos(a) * (rad * 0.78);
      const hy = cyS + Math.sin(a) * (rad * 0.78);
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255, 253, 246, 0.45)';
    ctx.lineWidth = 1.4 * scale;
    ctx.stroke();

    // Crisp corner node diamond accents
    for (let i = 0; i < 3; i++) {
      const a = rot + (i * Math.PI * 2) / 3;
      const nx = cx + Math.cos(a) * rad;
      const ny = cyS + Math.sin(a) * rad;
      ctx.fillStyle = '#E8FFFC';
      ctx.beginPath();
      ctx.arc(nx, ny, 3.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Hit flash silhouette
  if (state.hitFlash) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  ctx.restore();
}
