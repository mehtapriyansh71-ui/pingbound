import {
  BUILDINGS,
  FOUNTAIN_CENTER,
  PROPS,
  ROADS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type BuildingDef,
} from '../../data/campusMapData';
import type { TimeOfDay } from '../../types/game';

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

/**
 * Generates crisp, richly illustrated Day and Night baked ground layers for the
 * connected 2400x1600 campus map. Night mode is a true atmospheric re-lighting
 * (deep twilight slate, cool moonlight shadows, warm lit windows, glowing signs,
 * and golden streetlamp light pools) — NOT a flat black overlay.
 */
export function renderCampusBaseCanvas(timeOfDay: TimeOfDay): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  const isNight = timeOfDay === 'night';

  // 1. Lush campus grass base with subtle mowed stripes
  ctx.fillStyle = isNight ? '#1E3339' : '#78B268';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  ctx.fillStyle = isNight ? 'rgba(42, 74, 82, 0.35)' : 'rgba(138, 194, 114, 0.35)';
  for (let x = 0; x < WORLD_WIDTH; x += 120) {
    ctx.fillRect(x, 0, 60, WORLD_HEIGHT);
  }

  // Subtle scattered clover/grass tufts
  ctx.fillStyle = isNight ? 'rgba(92, 138, 132, 0.22)' : 'rgba(84, 138, 72, 0.3)';
  for (let i = 0; i < 220; i++) {
    const gx = ((i * 397) % (WORLD_WIDTH - 120)) + 60;
    const gy = ((i * 613) % (WORLD_HEIGHT - 120)) + 60;
    ctx.beginPath();
    ctx.ellipse(gx, gy, 5, 2.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer campus hedge perimeter wall
  ctx.fillStyle = isNight ? '#14242A' : '#4E8248';
  ctx.fillRect(0, 0, WORLD_WIDTH, 54);
  ctx.fillRect(0, WORLD_HEIGHT - 54, WORLD_WIDTH, 54);
  ctx.fillRect(0, 0, 54, WORLD_HEIGHT);
  ctx.fillRect(WORLD_WIDTH - 54, 0, 54, WORLD_HEIGHT);

  // Decorative perimeter fence rail
  ctx.strokeStyle = isNight ? '#445C6E' : '#2C3548';
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 54, WORLD_WIDTH - 108, WORLD_HEIGHT - 108);

  // 2. Sidewalks under roads
  for (const r of ROADS) {
    if (r.orientation === 'plaza') {
      ctx.fillStyle = isNight ? '#4C546A' : '#DDD2BA';
      rr(ctx, r.x - 10, r.y - 10, r.w + 20, r.h + 20, 26);
      ctx.fill();
      ctx.strokeStyle = isNight ? '#68738E' : '#B9AA8F';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      ctx.fillStyle = isNight ? '#515A6F' : '#E2D8C4';
      rr(ctx, r.x - 14, r.y - 14, r.w + 28, r.h + 28, 12);
      ctx.fill();
    }
  }

  // 3. Asphalt roads & paved Quad plaza
  for (const r of ROADS) {
    if (r.orientation === 'plaza') {
      // Warm sandstone courtyard tile pattern
      ctx.fillStyle = isNight ? '#394156' : '#EBDDC2';
      rr(ctx, r.x, r.y, r.w, r.h, 20);
      ctx.fill();

      ctx.strokeStyle = isNight ? 'rgba(130, 146, 178, 0.18)' : 'rgba(155, 134, 102, 0.25)';
      ctx.lineWidth = 1.5;
      for (let tx = r.x + 48; tx < r.x + r.w; tx += 48) {
        ctx.beginPath();
        ctx.moveTo(tx, r.y);
        ctx.lineTo(tx, r.y + r.h);
        ctx.stroke();
      }
      for (let ty = r.y + 48; ty < r.y + r.h; ty += 48) {
        ctx.beginPath();
        ctx.moveTo(r.x, ty);
        ctx.lineTo(r.x + r.w, ty);
        ctx.stroke();
      }
      // Quad decorative compass ring around fountain
      ctx.strokeStyle = isNight ? '#4E6B84' : '#C7B08A';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, FOUNTAIN_CENTER.radius + 36, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = isNight ? '#2B3244' : '#646B78';
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Center lane dashes on Main Avenue & horizontal roads
      ctx.strokeStyle = isNight ? 'rgba(244, 185, 66, 0.42)' : 'rgba(255, 244, 214, 0.65)';
      ctx.lineWidth = r.routeId === 'main_avenue' ? 4 : 2.5;
      ctx.setLineDash([22, 18]);
      ctx.beginPath();
      if (r.orientation === 'horizontal') {
        ctx.moveTo(r.x + 18, r.y + r.h / 2);
        ctx.lineTo(r.x + r.w - 18, r.y + r.h / 2);
      } else {
        ctx.moveTo(r.x + r.w / 2, r.y + 18);
        ctx.lineTo(r.x + r.w / 2, r.y + r.h - 18);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Zebra crosswalks near Main Quad intersections
  const drawCrosswalk = (x: number, y: number, vertical: boolean) => {
    ctx.fillStyle = isNight ? 'rgba(218, 224, 238, 0.42)' : 'rgba(255, 252, 244, 0.78)';
    for (let i = 0; i < 5; i++) {
      if (vertical) ctx.fillRect(x, y + i * 24, 30, 12);
      else ctx.fillRect(x + i * 22, y, 12, 30);
    }
  };
  drawCrosswalk(918, 738, true);
  drawCrosswalk(1456, 738, true);
  drawCrosswalk(405, 682, false);
  drawCrosswalk(1930, 682, false);

  // Subtle painted parking stripes beside Hostel
  ctx.strokeStyle = isNight ? 'rgba(210, 220, 235, 0.25)' : 'rgba(255, 252, 244, 0.55)';
  ctx.lineWidth = 2;
  for (let px = 1580; px <= 1690; px += 28) {
    ctx.beginPath();
    ctx.moveTo(px, 1126);
    ctx.lineTo(px, 1152);
    ctx.stroke();
  }

  // Subtle painted lane titles directly on asphalt for intuitive navigation!
  ctx.save();
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = isNight ? 'rgba(244, 185, 66, 0.36)' : 'rgba(255, 250, 235, 0.52)';
  ctx.fillText('MAIN AVENUE  •  FAST & INTENSE', 680, 818);
  ctx.fillText('MAIN AVENUE  •  HIGH REWARD', 1720, 818);
  ctx.fillText('LIBRARY LANE', 680, 444);
  ctx.fillText('HOSTEL ROAD  •  SAFER ROUTE', 700, 1192);
  ctx.restore();

  // 4. Fountain stone basin (animated water ripples overlaid by scene)
  ctx.save();
  ctx.fillStyle = isNight ? '#1E2738' : 'rgba(27,34,48,0.2)';
  ctx.beginPath();
  ctx.ellipse(FOUNTAIN_CENTER.x + 8, FOUNTAIN_CENTER.y + 10, FOUNTAIN_CENTER.radius + 6, FOUNTAIN_CENTER.radius + 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isNight ? '#5C667E' : '#CFC5B3';
  ctx.beginPath();
  ctx.arc(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, FOUNTAIN_CENTER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1D2433';
  ctx.lineWidth = 3;
  ctx.stroke();

  const waterGrad = ctx.createRadialGradient(
    FOUNTAIN_CENTER.x - 10,
    FOUNTAIN_CENTER.y - 10,
    8,
    FOUNTAIN_CENTER.x,
    FOUNTAIN_CENTER.y,
    FOUNTAIN_CENTER.radius - 10
  );
  if (isNight) {
    waterGrad.addColorStop(0, '#3C91B0');
    waterGrad.addColorStop(1, '#194961');
  } else {
    waterGrad.addColorStop(0, '#6AD0E6');
    waterGrad.addColorStop(1, '#2D8DA8');
  }
  ctx.fillStyle = waterGrad;
  ctx.beginPath();
  ctx.arc(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, FOUNTAIN_CENTER.radius - 10, 0, Math.PI * 2);
  ctx.fill();
  // Central stone plinth
  ctx.fillStyle = isNight ? '#7E88A0' : '#E8DFCF';
  ctx.beginPath();
  ctx.arc(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 5. Render static lower ground props (benches, dustbins, bike racks, notices, signposts)
  for (const p of PROPS) {
    if (p.kind === 'bench') {
      ctx.fillStyle = 'rgba(18, 24, 38, 0.22)';
      rr(ctx, p.x - 24, p.y - 5, 52, 18, 4);
      ctx.fill();
      ctx.fillStyle = isNight ? '#6E4C3A' : '#A96B3D';
      rr(ctx, p.x - 26, p.y - 10, 52, 16, 4);
      ctx.fill();
      ctx.strokeStyle = '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#333C4F';
      ctx.fillRect(p.x - 21, p.y - 10, 4, 16);
      ctx.fillRect(p.x + 17, p.y - 10, 4, 16);
    } else if (p.kind === 'dustbin') {
      ctx.fillStyle = isNight ? '#2B5B64' : '#2A9D8F';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#1D2433';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'bike_rack') {
      ctx.strokeStyle = isNight ? '#7E8BA3' : '#404B5E';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.strokeRect(p.x - 24 + i * 14, p.y - 10, 6, 20);
      }
    } else if (p.kind === 'notice_board') {
      ctx.fillStyle = '#6E492D';
      rr(ctx, p.x - 22, p.y - 18, 44, 24, 4);
      ctx.fill();
      ctx.strokeStyle = '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Pinned colorful flyers
      ctx.fillStyle = '#F6EFE2';
      ctx.fillRect(p.x - 16, p.y - 13, 12, 14);
      ctx.fillStyle = '#F4B942';
      ctx.fillRect(p.x - 1, p.y - 13, 11, 10);
      ctx.fillStyle = '#E85D3F';
      ctx.fillRect(p.x + 12, p.y - 12, 6, 12);
      // Posts
      ctx.fillStyle = '#4A311E';
      ctx.fillRect(p.x - 17, p.y + 6, 5, 10);
      ctx.fillRect(p.x + 12, p.y + 6, 5, 10);
    } else if (p.kind === 'sign') {
      ctx.fillStyle = isNight ? '#1E3E52' : '#1F7A8C';
      rr(ctx, p.x - 42, p.y - 20, 84, 20, 5);
      ctx.fill();
      ctx.strokeStyle = isNight ? '#7FD1E0' : '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label || '', p.x, p.y - 10);
      ctx.fillStyle = '#333C4F';
      ctx.fillRect(p.x - 2.5, p.y, 5, 12);
    } else if (p.kind === 'bush') {
      ctx.fillStyle = isNight ? '#1D423A' : '#4C914B';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 24, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x - 12, p.y + 4, 14, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + 12, p.y + 3, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isNight ? '#132824' : '#316131';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (p.kind === 'lamp') {
      // Cast subtle shadow in day, warm light pool at night!
      if (isNight) {
        const g = ctx.createRadialGradient(p.x, p.y + 6, 4, p.x, p.y + 6, 125);
        g.addColorStop(0, 'rgba(255, 214, 130, 0.36)');
        g.addColorStop(0.55, 'rgba(244, 185, 66, 0.12)');
        g.addColorStop(1, 'rgba(244, 185, 66, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y + 6, 125, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2C3548';
      ctx.fillRect(p.x - 3, p.y - 30, 6, 36);
      ctx.beginPath();
      ctx.arc(p.x, p.y + 6, 6, 0, Math.PI * 2);
      ctx.fill();
      // Glowing lamp head
      ctx.fillStyle = isNight ? '#FFE599' : '#FFF8E0';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 32, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // 6. Campus Buildings (2.5D top-down roofs + extruded front facades + warm night windows!)
  for (const b of BUILDINGS) {
    drawBuilding(ctx, b, isNight);
  }

  // 7. Ambient night sky-tint vignette (gentle, keeps combat super readable!)
  if (isNight) {
    ctx.fillStyle = 'rgba(14, 24, 48, 0.16)';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  return canvas;
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: BuildingDef, isNight: boolean): void {
  const roofH = b.h - b.facadeHeight;
  const outline = '#1B2230';

  // Ground shadow cast toward bottom-right
  ctx.fillStyle = isNight ? 'rgba(6, 10, 22, 0.42)' : 'rgba(24, 34, 48, 0.2)';
  rr(ctx, b.x + 14, b.y + 18, b.w, b.h, 12);
  ctx.fill();

  // Extruded front wall facade
  ctx.fillStyle = isNight ? b.wallColorNight : b.wallColorDay;
  ctx.fillRect(b.x, b.y + roofH, b.w, b.facadeHeight);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3;
  ctx.strokeRect(b.x, b.y + roofH, b.w, b.facadeHeight);

  // Subtle base plinth
  ctx.fillStyle = isNight ? 'rgba(18, 22, 34, 0.45)' : 'rgba(120, 108, 92, 0.28)';
  ctx.fillRect(b.x, b.y + b.h - 10, b.w, 10);

  // Roof deck with bevel & overhang
  ctx.fillStyle = isNight ? b.roofColorNight : b.roofColorDay;
  rr(ctx, b.x - 6, b.y, b.w + 12, roofH + 10, 12);
  ctx.fill();
  ctx.stroke();

  // Inner roof panel detail (AC units, skylight, solar panels for CS Lab)
  ctx.fillStyle = isNight ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.14)';
  rr(ctx, b.x + 14, b.y + 16, b.w - 28, roofH - 22, 8);
  ctx.fill();
  ctx.strokeStyle = isNight ? 'rgba(255,255,255,0.12)' : 'rgba(27,34,48,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (b.style === 'library') {
    // Classic skylight strip
    ctx.fillStyle = isNight ? '#5C82A0' : '#9AD4E8';
    rr(ctx, b.x + b.w * 0.28, b.y + 32, b.w * 0.44, 42, 8);
    ctx.fill();
    ctx.stroke();
  } else if (b.style === 'lab') {
    // Sleek rooftop solar array
    ctx.fillStyle = isNight ? '#1D425A' : '#1F5C7E';
    for (let sx = b.x + 36; sx < b.x + b.w - 80; sx += 76) {
      ctx.fillRect(sx, b.y + 34, 62, 36);
      ctx.strokeRect(sx, b.y + 34, 62, 36);
    }
  } else if (b.style === 'cafeteria') {
    // Striped awning edge!
    const stripes = 11;
    const sw = b.w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#E85D3F' : '#FFF7E8';
      ctx.fillRect(b.x + i * sw, b.y + roofH - 2, sw, 16);
    }
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y + roofH - 2, b.w, 16);
  }

  // Facade windows (warm golden glow at night!)
  const winPadX = 28;
  const usableW = b.w - winPadX * 2;
  const stepX = usableW / b.windowsCols;
  for (let row = 0; row < b.windowsRows; row++) {
    for (let col = 0; col < b.windowsCols; col++) {
      const wx = b.x + winPadX + col * stepX + (stepX - 28) / 2;
      const wy = b.y + roofH + 14 + row * 22;
      // Leave space in center for entrance door
      if (Math.abs(wx + 14 - b.doorX) < 38) continue;

      const litAtNight = isNight && (row + col + b.id.length) % 3 !== 0;
      ctx.fillStyle = litAtNight ? '#FFD27A' : isNight ? '#2B354B' : '#7BAFC4';
      rr(ctx, wx, wy, 28, 14, 3);
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      if (b.hasBalconies) {
        ctx.fillStyle = isNight ? '#3E475E' : '#9AA4B5';
        ctx.fillRect(wx - 4, wy + 12, 36, 4);
      }
    }
  }

  // Entrance Door + soft welcome glow
  const doorW = 54;
  const doorH = 38;
  const dx = b.doorX - doorW / 2;
  const dy = b.y + b.h - doorH;
  if (isNight) {
    const dg = ctx.createRadialGradient(b.doorX, b.y + b.h + 10, 4, b.doorX, b.y + b.h + 10, 72);
    dg.addColorStop(0, 'rgba(255, 210, 122, 0.38)');
    dg.addColorStop(1, 'rgba(255, 210, 122, 0)');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(b.doorX, b.y + b.h + 10, 72, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = isNight ? '#FFB958' : '#3A4A60';
  rr(ctx, dx, dy, doorW, doorH, 6);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Prominent Signboard above door
  ctx.save();
  const signW = Math.min(180, b.signText.length * 11 + 36);
  const sx = b.doorX - signW / 2;
  const sy = b.y + roofH - 18;
  ctx.fillStyle = isNight ? '#192236' : b.accentColor;
  rr(ctx, sx, sy, signW, 24, 6);
  ctx.fill();
  ctx.strokeStyle = isNight ? b.accentColor : outline;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#FFFDF8';
  ctx.font = 'bold 11.5px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.signText, b.doorX, sy + 12.5);
  ctx.restore();
}
