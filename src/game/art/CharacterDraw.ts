import type { CharacterVisualState } from '../../types/game';

/**
 * Shared high-craft Canvas2D articulated character rig for PINGBOUND.
 * Used identically by BOTH the Character Selection live previews and the
 * in-world Phaser 3 Player CanvasTexture, guaranteeing 100% visual parity.
 *
 * Distinct original protagonists:
 * - Character A ('boy' / Aarav): Teal varsity hoodie, cream sleeves, coral sneakers,
 *   dark slate joggers, warm amber-orange backpack with pins, swept spiky hair.
 * - Character B ('girl' / Diya): Cropped indigo denim jacket, cream tee, dusty-rose
 *   scarf/collar accent, teal pleated culottes/shorts, coral-gold satchel backpack,
 *   layered chestnut hair with bouncy high ponytail & side locks.
 */

interface Palette {
  skin: string;
  skinShade: string;
  blush: string;
  hair: string;
  hairHi: string;
  hairShadow: string;
  topMain: string;
  topShade: string;
  topAccent: string;
  sleeve: string;
  bottom: string;
  bottomShade: string;
  shoe: string;
  shoeSole: string;
  bag: string;
  bagShade: string;
  bagStrap: string;
  stylus: string;
  outline: string;
}

const PALETTES: Record<'boy' | 'girl', Palette> = {
  boy: {
    skin: '#F3C5A3',
    skinShade: '#DFA680',
    blush: 'rgba(232, 93, 63, 0.25)',
    hair: '#242A3A',
    hairHi: '#3E4964',
    hairShadow: '#151924',
    topMain: '#1F7A8C',
    topShade: '#155966',
    topAccent: '#F5EFE2',
    sleeve: '#F0E9DA',
    bottom: '#2C3548',
    bottomShade: '#1D2432',
    shoe: '#E85D3F',
    shoeSole: '#FFF9F0',
    bag: '#E69F2E',
    bagShade: '#BA7B18',
    bagStrap: '#5C4024',
    stylus: '#3FD8C9',
    outline: '#1B2130',
  },
  girl: {
    skin: '#F6CCA8',
    skinShade: '#E0AA83',
    blush: 'rgba(224, 82, 123, 0.28)',
    hair: '#4A2C22',
    hairHi: '#744838',
    hairShadow: '#2E1A13',
    topMain: '#38518A',
    topShade: '#253864',
    topAccent: '#F6EFE2',
    sleeve: '#435F9E',
    bottom: '#1F7A8C',
    bottomShade: '#155663',
    shoe: '#E0527B',
    shoeSole: '#FFF9F0',
    bag: '#E85D3F',
    bagShade: '#B64026',
    bagStrap: '#F0A202',
    stylus: '#F7C948',
    outline: '#1B2130',
  },
};

function roundRectPath(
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
  const footY = height * 0.84;

  // Normalize facing into 8-direction cues
  const ang = state.facingAngle;
  const cosA = Math.cos(ang);
  const sinA = Math.sin(ang);
  const isBack = sinA < -0.35;
  const isFront = sinA > 0.28;
  const flipX = cosA < -0.15 ? -1 : 1;
  const sideFactor = Math.min(1, Math.abs(cosA)); // 0 front/back, 1 pure side
  const facingOffsetX = cosA * 3.5;

  // Animation kinematics
  const isMoving = state.animState === 'walk' || state.animState === 'run';
  const isRun = state.animState === 'run';
  const moveFreq = isRun ? 14 : 9.2;
  const strideAmp = isRun ? 1.0 : state.animState === 'walk' ? 0.65 : 0;
  const phase = t * moveFreq;
  const leftSwing = Math.sin(phase) * strideAmp;
  const rightSwing = -leftSwing;

  const breath = Math.sin(t * 2.8) * (isMoving ? 0.6 : 1.5);
  let bobY = isMoving ? -Math.abs(Math.cos(phase)) * (isRun ? 6.5 : 3.8) : breath;
  let leanX = isMoving ? cosA * (isRun ? 7 : 3) : 0;
  let tilt = isMoving ? cosA * (isRun ? 0.14 : 0.06) : 0;
  let squashX = 1;
  let squashY = 1;
  let armRaiseL = 0;
  let armRaiseR = 0;
  let attackThrust = 0;
  let bodyAlpha = 1;
  let defeatRot = 0;

  if (state.animState === 'idle_alt') {
    tilt = Math.sin(t * 2.1) * 0.08;
    bobY -= Math.abs(Math.sin(t * 2.4)) * 1.4;
  } else if (state.animState === 'dash') {
    const p = state.animProgress;
    leanX = cosA * 11;
    tilt = cosA * 0.28;
    squashX = 1.18;
    squashY = 0.86;
    bobY -= 5 * Math.sin(p * Math.PI);
  } else if (state.animState === 'attack' || state.animState === 'special') {
    const p = state.animProgress;
    // Anticipation (0..0.28) -> Impact thrust (0.28..0.62) -> Recovery
    let leadRaise = 0;
    if (p < 0.28) {
      const k = p / 0.28;
      tilt = -cosA * 0.12 * k;
      squashX = 0.94;
      squashY = 1.06;
      leadRaise = -0.5 * k;
    } else if (p < 0.65) {
      const k = (p - 0.28) / 0.37;
      attackThrust = Math.sin(k * Math.PI);
      tilt = cosA * 0.18 * attackThrust;
      squashX = 1.08;
      squashY = 0.94;
      leadRaise = 1.0;
    } else {
      const k = 1 - (p - 0.65) / 0.35;
      attackThrust = k * 0.35;
      leadRaise = k * 0.4;
    }
    if (flipX < 0) armRaiseL = leadRaise;
    else armRaiseR = leadRaise;
    if (state.animState === 'special') {
      bobY -= 4 * Math.sin(p * Math.PI);
      armRaiseL = 0.95 * Math.sin(p * Math.PI);
      armRaiseR = 1.0 * Math.sin(p * Math.PI);
    }
  } else if (state.animState === 'hit' || state.animState === 'knockback') {
    const p = state.animProgress;
    tilt = -flipX * (state.animState === 'knockback' ? 0.32 : 0.18) * (1 - p);
    leanX = -flipX * (state.animState === 'knockback' ? 9 : 4) * (1 - p);
    squashX = 1.1;
    squashY = 0.9;
  } else if (state.animState === 'collect') {
    const p = state.animProgress;
    bobY -= 8 * Math.sin(p * Math.PI);
    armRaiseL = 1.2 * Math.sin(p * Math.PI);
    armRaiseR = 1.2 * Math.sin(p * Math.PI);
    squashX = 0.96 + 0.08 * Math.sin(p * Math.PI);
    squashY = 1.04 - 0.06 * Math.sin(p * Math.PI);
  } else if (state.animState === 'victory') {
    const hop = Math.abs(Math.sin(t * 6.5));
    bobY = -hop * 12;
    armRaiseL = 1.35 + Math.sin(t * 8) * 0.15;
    armRaiseR = 1.35 - Math.sin(t * 8) * 0.15;
    tilt = Math.sin(t * 4) * 0.08;
    squashX = hop < 0.15 ? 1.1 : 0.96;
    squashY = hop < 0.15 ? 0.9 : 1.05;
  } else if (state.animState === 'defeat') {
    const p = Math.min(1, state.animProgress);
    defeatRot = flipX * p * 1.18;
    bobY = p * 8;
    bodyAlpha = 0.95;
  } else if (state.animState === 'boss_brace') {
    bobY = Math.sin(t * 6) * 1.2;
    squashX = 1.07;
    squashY = 0.93;
    armRaiseL = 0.45;
    armRaiseR = 0.55;
  }

  // Ground contact shadow
  ctx.save();
  const shadowScale = Math.max(0.68, 1 + bobY / 45);
  ctx.fillStyle = state.flowActive ? 'rgba(240, 162, 2, 0.28)' : 'rgba(20, 26, 40, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, footY + 2 * scale, 22 * scale * shadowScale, 7.5 * scale * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Flow State / Speed Boost subtle aura under feet
  if (state.flowActive || state.speedBoostActive) {
    ctx.save();
    ctx.strokeStyle = state.flowActive ? 'rgba(240, 162, 2, 0.85)' : 'rgba(46, 196, 182, 0.8)';
    ctx.lineWidth = 2.6 * scale;
    const pulse = 1 + Math.sin(t * 10) * 0.08;
    ctx.beginPath();
    ctx.ellipse(cx, footY + 1 * scale, 27 * scale * pulse, 10 * scale * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Dash speed afterimage trails
  if (state.animState === 'dash') {
    for (let i = 1; i <= 2; i++) {
      ctx.save();
      ctx.globalAlpha = 0.26 - i * 0.09;
      ctx.fillStyle = state.character === 'boy' ? '#3FD8C9' : '#F7C948';
      ctx.translate(cx - cosA * i * 16 * scale, footY - 36 * scale - sinA * i * 8 * scale);
      ctx.beginPath();
      ctx.ellipse(0, 0, 16 * scale, 26 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Transform root for character body
  ctx.save();
  ctx.globalAlpha = bodyAlpha;
  ctx.translate(cx + leanX * scale, footY + bobY * scale);
  ctx.rotate(defeatRot + tilt);
  ctx.scale(squashX * scale, squashY * scale);

  const lineW = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = lineW;

  // Hair / Ponytail behind body when facing forward
  const bagSwing = isMoving ? Math.sin(phase + 0.6) * (isRun ? 3.5 : 2) : Math.sin(t * 2.8) * 0.8;
  if (!isBack) {
    // Backpack peeks behind torso
    ctx.save();
    ctx.translate(-facingOffsetX * 1.1, -34 + bagSwing * 0.5);
    ctx.fillStyle = pal.bagShade;
    roundRectPath(ctx, -18, -14, 36, 28, 9);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (state.character === 'girl') {
      // Bouncy ponytail behind head
      const sway = Math.sin(t * (isRun ? 13 : 3.2)) * (isRun ? 6 : 2.5);
      ctx.save();
      ctx.translate(-facingOffsetX * 0.8 - flipX * 6, -64 + bagSwing * 0.4);
      ctx.fillStyle = pal.hair;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.bezierCurveTo(
        -flipX * 14 + sway,
        2,
        -flipX * 18 + sway * 1.2,
        20,
        -flipX * 8 + sway * 1.3,
        30
      );
      ctx.bezierCurveTo(
        -flipX * 2 + sway,
        24,
        flipX * 4 + sway * 0.6,
        12,
        flipX * 4,
        0
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // ---- LEGS & SNEAKERS ----
  const drawLeg = (hipX: number, swing: number, isLeft: boolean) => {
    const legLift = Math.max(0, swing) * 5;
    const footOffsetX = sideFactor > 0.45 ? swing * 12 : 0;
    const footOffsetY = isFront || isBack ? swing * 5.5 : -legLift;

    ctx.save();
    ctx.translate(hipX, -18);

    if (state.character === 'boy') {
      // Joggers
      ctx.fillStyle = isLeft ? pal.bottom : pal.bottomShade;
      roundRectPath(ctx, -5.5 + footOffsetX * 0.35, 0, 11, 14 + footOffsetY * 0.5, 4);
      ctx.fill();
      ctx.stroke();
    } else {
      // Legs below teal pleated culottes
      ctx.fillStyle = pal.skin;
      roundRectPath(ctx, -4 + footOffsetX * 0.35, 1, 8, 12 + footOffsetY * 0.5, 3);
      ctx.fill();
      ctx.stroke();
      // Cute crew sock
      ctx.fillStyle = '#FFF9F0';
      roundRectPath(ctx, -4.3 + footOffsetX * 0.45, 9 + footOffsetY * 0.35, 8.6, 5, 2);
      ctx.fill();
      ctx.stroke();
    }

    // Sneaker
    ctx.translate(footOffsetX * 0.7, 13 + footOffsetY * 0.65);
    ctx.fillStyle = pal.shoe;
    roundRectPath(ctx, -6.5, -2.5, 13.5, 8.5, 4);
    ctx.fill();
    ctx.stroke();
    // White sole stripe
    ctx.fillStyle = pal.shoeSole;
    roundRectPath(ctx, -6, 3.2, 12.5, 2.8, 1.5);
    ctx.fill();
    ctx.restore();
  };

  drawLeg(-7, leftSwing, true);
  drawLeg(7, rightSwing, false);

  // Girl pleated skirt-shorts hem
  if (state.character === 'girl') {
    ctx.save();
    ctx.fillStyle = pal.bottom;
    ctx.beginPath();
    ctx.moveTo(-13, -24);
    ctx.lineTo(13, -24);
    ctx.lineTo(16.5, -11);
    ctx.lineTo(-16.5, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pleat lines
    ctx.strokeStyle = pal.bottomShade;
    ctx.lineWidth = 1.6;
    for (const px of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(px * 0.85, -23);
      ctx.lineTo(px, -12);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- TORSO ----
  const drawArm = (side: -1 | 1, swing: number, raise: number, holdStylus: boolean) => {
    ctx.save();
    ctx.translate(side * 14.5, -42);
    const armAngle = side * 0.16 + swing * 0.35 - side * raise * 1.45;
    ctx.rotate(armAngle);

    // Sleeve
    ctx.fillStyle = pal.sleeve;
    roundRectPath(ctx, -5, 0, 10, 18, 5);
    ctx.fill();
    ctx.stroke();

    // Hand
    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.arc(0, 19, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Focus Stylus / energy wand during attack/special/brace
    if (holdStylus && (attackThrust > 0.05 || state.animState === 'boss_brace' || state.flowActive)) {
      ctx.save();
      ctx.translate(0, 20);
      ctx.rotate(side * -0.45);
      ctx.fillStyle = pal.outline;
      roundRectPath(ctx, -2, -2, 4, 18, 2);
      ctx.fill();
      ctx.fillStyle = pal.stylus;
      ctx.beginPath();
      ctx.arc(0, 17, 4.5 + attackThrust * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  };

  drawArm(-1, rightSwing * 0.9, armRaiseL, flipX < 0);

  // Main jacket/hoodie body
  ctx.save();
  ctx.fillStyle = pal.topMain;
  roundRectPath(ctx, -14.5, -46, 29, 28, 10);
  ctx.fill();
  ctx.stroke();

  // Subtle shading side
  ctx.fillStyle = pal.topShade;
  ctx.beginPath();
  ctx.moveTo(4, -46);
  ctx.lineTo(14.5, -46);
  ctx.lineTo(14.5, -18);
  ctx.lineTo(6, -18);
  ctx.closePath();
  ctx.save();
  roundRectPath(ctx, -14.5, -46, 29, 28, 10);
  ctx.clip();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = pal.outline;
  roundRectPath(ctx, -14.5, -46, 29, 28, 10);
  ctx.stroke();

  if (!isBack) {
    if (state.character === 'boy') {
      // Varsity cream center zipper/stripe & drawstrings
      ctx.fillStyle = pal.topAccent;
      roundRectPath(ctx, -4, -45, 8, 26, 2);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2.5, -42);
      ctx.lineTo(-3.5, -31);
      ctx.moveTo(2.5, -42);
      ctx.lineTo(3.5, -31);
      ctx.stroke();
    } else {
      // Cropped denim jacket open over cream tee + coral scarf accent
      ctx.fillStyle = pal.topAccent;
      roundRectPath(ctx, -5.5, -44, 11, 24, 3);
      ctx.fill();
      ctx.fillStyle = '#E85D3F';
      roundRectPath(ctx, -10.5, -47, 21, 6.5, 3);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Backpack straps on shoulders
    ctx.strokeStyle = pal.bagStrap;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-9.5, -45);
    ctx.lineTo(-8.5, -24);
    ctx.moveTo(9.5, -45);
    ctx.lineTo(8.5, -24);
    ctx.stroke();
  } else {
    // Full backpack rendered cleanly on back when facing away
    ctx.save();
    ctx.translate(0, -34 + bagSwing * 0.5);
    ctx.fillStyle = pal.bag;
    roundRectPath(ctx, -14.5, -13, 29, 27, 8);
    ctx.fill();
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Pocket
    ctx.fillStyle = pal.bagShade;
    roundRectPath(ctx, -10, 0, 20, 10, 4);
    ctx.fill();
    ctx.stroke();
    // Little campus enamel pin
    ctx.fillStyle = state.character === 'boy' ? '#3FD8C9' : '#F7C948';
    ctx.beginPath();
    ctx.arc(6.5, -6.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  drawArm(1, leftSwing * 0.9, armRaiseR, flipX >= 0);

  // ---- HEAD ----
  ctx.save();
  const headBob = isMoving ? Math.sin(phase) * 1.1 : breath * 0.4;
  ctx.translate(facingOffsetX * 0.35, -61 + headBob);

  // Ears
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(-16.5, 1, 4.2, 0, Math.PI * 2);
  ctx.arc(16.5, 1, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head base
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle jaw shading
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 16, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = pal.skinShade;
  ctx.fillRect(-18, 9, 36, 9);
  ctx.restore();

  // Re-outline head cleanly
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = lineW;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 16, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Hair cap / stylized back hair
  if (isBack) {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.ellipse(0, -1, 18.2, 16.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Highlight curve
    ctx.strokeStyle = pal.hairHi;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -4, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    if (state.character === 'girl') {
      // Hair tie & ponytail bouncing in front of viewer on back view
      ctx.fillStyle = '#F0A202';
      ctx.beginPath();
      ctx.ellipse(0, 3, 5.5, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 2;
      ctx.stroke();

      const sway = Math.sin(t * (isRun ? 13 : 3.2)) * (isRun ? 5 : 2);
      ctx.fillStyle = pal.hair;
      ctx.beginPath();
      ctx.moveTo(-5, 4);
      ctx.quadraticCurveTo(-9 + sway, 18, -3 + sway * 1.2, 26);
      ctx.quadraticCurveTo(3 + sway * 1.2, 26, 8 + sway, 16);
      ctx.quadraticCurveTo(6, 7, 5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Expressive Face
    const eyeShiftX = cosA * 3.8;
    const isBlinking =
      state.animState !== 'defeat' &&
      state.animState !== 'hit' &&
      Math.sin(t * 1.25) > 0.985;
    const eyeY = 1.5;

    // Cheek blush
    ctx.fillStyle = pal.blush;
    ctx.beginPath();
    ctx.ellipse(-9.5 + eyeShiftX * 0.6, 6.2, 4, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(9.5 + eyeShiftX * 0.6, 6.2, 4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    const eyePositions = [-6.2 + eyeShiftX, 6.2 + eyeShiftX];
    for (const ex of eyePositions) {
      if (state.animState === 'defeat') {
        // X-eyes or squeezed tired eyes
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ex - 2.6, eyeY - 2);
        ctx.lineTo(ex + 2.6, eyeY + 2);
        ctx.moveTo(ex + 2.6, eyeY - 2);
        ctx.lineTo(ex - 2.6, eyeY + 2);
        ctx.stroke();
      } else if (isBlinking || state.animState === 'hit' || state.animState === 'victory') {
        ctx.strokeStyle = pal.outline;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        if (state.animState === 'victory') {
          ctx.arc(ex, eyeY + 1.5, 3.2, Math.PI * 1.1, Math.PI * 1.9);
        } else {
          ctx.moveTo(ex - 3, eyeY);
          ctx.lineTo(ex + 3, eyeY);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = pal.outline;
        ctx.beginPath();
        ctx.ellipse(ex, eyeY, 2.6, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Catchlight spark
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex - 0.8, eyeY - 1.3, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Eyebrows
    ctx.strokeStyle = pal.hair;
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const ex = eyePositions[i];
      const browTilt =
        state.animState === 'attack' || state.animState === 'special' || state.animState === 'boss_brace'
          ? (i === 0 ? 1.8 : -1.8)
          : state.animState === 'hit'
            ? (i === 0 ? -1.8 : 1.8)
            : 0;
      ctx.beginPath();
      ctx.moveTo(ex - 3.2, eyeY - 5.5 - browTilt * 0.5);
      ctx.lineTo(ex + 3.2, eyeY - 5.5 + browTilt * 0.5);
      ctx.stroke();
    }

    // Mouth expression
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2;
    const mx = eyeShiftX * 0.65;
    if (state.animState === 'victory' || state.animState === 'collect') {
      ctx.fillStyle = '#D64550';
      ctx.beginPath();
      ctx.arc(mx, 8, 3.6, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    } else if (state.animState === 'hit' || state.animState === 'knockback') {
      ctx.fillStyle = pal.outline;
      ctx.beginPath();
      ctx.ellipse(mx, 9, 2.4, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (state.animState === 'attack' || state.animState === 'special') {
      ctx.beginPath();
      ctx.moveTo(mx - 3, 9);
      ctx.lineTo(mx + 3, 8.2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(mx, 7.2, 3.4, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }

    // Hair front styling (distinct silhouettes!)
    ctx.fillStyle = pal.hair;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.2;
    if (state.character === 'boy') {
      // Swept athletic university fringe + cowlick
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.bezierCurveTo(-19, -18, -4, -22, 8, -19);
      ctx.lineTo(15, -23); // Signature swept tuft
      ctx.lineTo(14, -14);
      ctx.bezierCurveTo(20, -10, 19, 0, 17, 2);
      ctx.lineTo(13, -7);
      ctx.lineTo(8, -4);
      ctx.lineTo(2, -9);
      ctx.lineTo(-5, -3.5);
      ctx.lineTo(-12, -8);
      ctx.lineTo(-16, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gloss highlight
      ctx.strokeStyle = pal.hairHi;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-2, -11, 9, Math.PI * 1.15, Math.PI * 1.72);
      ctx.stroke();
    } else {
      // Layered side-swept bob fringe + golden hair clip
      ctx.beginPath();
      ctx.moveTo(-18.5, 4);
      ctx.bezierCurveTo(-20, -16, -8, -22, 6, -20);
      ctx.bezierCurveTo(18, -18, 20, -6, 18.5, 5);
      ctx.lineTo(14, 1);
      ctx.quadraticCurveTo(12, -8, 6, -6.5);
      ctx.quadraticCurveTo(-1, -10, -7, -5.5);
      ctx.quadraticCurveTo(-13, -6, -15, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Golden hair clip accent
      ctx.fillStyle = '#F0A202';
      roundRectPath(ctx, 6.5, -13, 8, 3.6, 1.8);
      ctx.fill();
      ctx.strokeStyle = pal.outline;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Gloss highlight
      ctx.strokeStyle = pal.hairHi;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(-1, -12, 9.5, Math.PI * 1.2, Math.PI * 1.8);
      ctx.stroke();
    }
  }

  ctx.restore(); // end head
  ctx.restore(); // end body root

  // Mute Shield / Reflection dome overlay
  if (state.shieldActive || state.animState === 'shield') {
    ctx.save();
    const shieldPulse = 1 + Math.sin(t * 7) * 0.04;
    const rad = 42 * scale * shieldPulse;
    const grad = ctx.createRadialGradient(cx, footY - 38 * scale, rad * 0.3, cx, footY - 38 * scale, rad);
    grad.addColorStop(0, 'rgba(63, 216, 201, 0.05)');
    grad.addColorStop(0.75, 'rgba(31, 122, 140, 0.22)');
    grad.addColorStop(1, 'rgba(63, 216, 201, 0.65)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, footY - 38 * scale, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(130, 240, 232, 0.9)';
    ctx.lineWidth = 2.5 * scale;
    ctx.stroke();
    ctx.restore();
  }

  // Hit flash silhouette tint
  if (state.hitFlash) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  ctx.restore();
}
