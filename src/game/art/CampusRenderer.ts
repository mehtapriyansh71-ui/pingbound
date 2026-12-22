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

export interface CampusArtAssets {
  grassTile?: HTMLImageElement | HTMLCanvasElement | null;
  plazaTile?: HTMLImageElement | HTMLCanvasElement | null;
  asphaltTile?: HTMLImageElement | HTMLCanvasElement | null;
  fountain?: HTMLImageElement | HTMLCanvasElement | null;
  buildings: Partial<Record<BuildingDef['style'], HTMLImageElement | HTMLCanvasElement | null>>;
}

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
 * Generates the richly illustrated, seamless-textured 2400x1600 Day & Night campus maps.
 * Combines real hand-painted grass, sandstone plaza, and university asphalt textures
 * with our cohesive Studio-Ghibli-inspired building & fountain sprites, crisp curb
 * details, ambient occlusion shadows, and true atmospheric Night lighting.
 */
export function renderCampusBaseCanvas(
  timeOfDay: TimeOfDay,
  assets?: CampusArtAssets
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  const isNight = timeOfDay === 'night';

  // 1. Hand-painted seamless campus grass base!
  const grassPat = assets?.grassTile ? ctx.createPattern(assets.grassTile, 'repeat') : null;
  if (grassPat) {
    ctx.fillStyle = grassPat;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  } else {
    ctx.fillStyle = '#72B063';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  // Gentle organic sunlit/moonlit atmospheric wash (NO artificial vertical mowing stripes!)
  if (isNight) {
    ctx.fillStyle = 'rgba(14, 26, 48, 0.60)';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  } else {
    const sunWash = ctx.createLinearGradient(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    sunWash.addColorStop(0, 'rgba(255, 244, 204, 0.14)');
    sunWash.addColorStop(0.55, 'rgba(255, 241, 198, 0)');
    sunWash.addColorStop(1, 'rgba(24, 48, 54, 0.12)');
    ctx.fillStyle = sunWash;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  // Tiny wildflower accents across lawns
  const flowerColors = isNight ? ['#7EAAB8', '#BCA46A'] : ['#FFF8D6', '#FFD0DF', '#A8EEDB', '#FFE184'];
  for (let i = 0; i < 160; i++) {
    const gx = ((i * 419) % (WORLD_WIDTH - 140)) + 70;
    const gy = ((i * 631) % (WORLD_HEIGHT - 140)) + 70;
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.globalAlpha = isNight ? 0.55 : 0.85;
    ctx.beginPath();
    ctx.arc(gx, gy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Curved landscaped garden islands with brick borders & stepping stones
  const gardenIslands = [
    { x: 640, y: 590, rx: 86, ry: 44 },
    { x: 1750, y: 590, rx: 86, ry: 44 },
    { x: 640, y: 980, rx: 82, ry: 42 },
    { x: 1750, y: 980, rx: 82, ry: 42 },
    { x: 240, y: 590, rx: 62, ry: 34 },
    { x: 2140, y: 595, rx: 62, ry: 34 },
  ];
  for (const gi of gardenIslands) {
    ctx.fillStyle = isNight ? '#1D2936' : 'rgba(28, 36, 48, 0.16)';
    ctx.beginPath();
    ctx.ellipse(gi.x + 3, gi.y + 5, gi.rx + 9, gi.ry + 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNight ? '#3E363A' : '#A9775B';
    ctx.beginPath();
    ctx.ellipse(gi.x, gi.y, gi.rx + 7, gi.ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isNight ? 'rgba(20, 26, 38, 0.65)' : 'rgba(84, 52, 34, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Textured garden soil & soft moss bed matching the painterly grass!
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(gi.x, gi.y, gi.rx, gi.ry, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = grassPat || (isNight ? '#1B3832' : '#4C8F4B');
    ctx.fillRect(gi.x - gi.rx, gi.y - gi.ry, gi.rx * 2, gi.ry * 2);
    ctx.fillStyle = isNight ? 'rgba(14, 28, 42, 0.62)' : 'rgba(46, 78, 38, 0.24)';
    ctx.fillRect(gi.x - gi.rx, gi.y - gi.ry, gi.rx * 2, gi.ry * 2);
    ctx.restore();
    for (let f = 0; f < 6; f++) {
      const fa = (f * Math.PI * 2) / 6 + 0.3;
      const fx = gi.x + Math.cos(fa) * gi.rx * 0.62;
      const fy = gi.y + Math.sin(fa) * gi.ry * 0.56;
      ctx.fillStyle = f % 2 === 0 ? (isNight ? 'rgba(196, 134, 156, 0.7)' : 'rgba(255, 168, 192, 0.92)') : (isNight ? 'rgba(208, 182, 114, 0.7)' : 'rgba(255, 228, 128, 0.92)');
      ctx.beginPath();
      ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sandstone stepping-stone footpaths connecting lawns
  const drawSteppingStones = (x1: number, y1: number, x2: number, y2: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const f = i / Math.max(1, count - 1);
      const sx = x1 + (x2 - x1) * f;
      const sy = y1 + (y2 - y1) * f;
      ctx.fillStyle = 'rgba(18, 24, 36, 0.22)';
      ctx.beginPath();
      ctx.ellipse(sx + 2, sy + 3, 13, 8, i % 2 === 0 ? 0.1 : -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isNight ? '#5C667E' : '#EADCC2';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 13, 8, i % 2 === 0 ? 0.1 : -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isNight ? '#353C4E' : '#A89779';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  };
  drawSteppingStones(640, 495, 640, 710, 6);
  drawSteppingStones(1750, 495, 1750, 710, 6);
  drawSteppingStones(640, 880, 640, 1110, 6);
  drawSteppingStones(1750, 880, 1750, 1110, 6);

  // Subtle textured outer hedge vignette (keeps painterly grass running edge-to-edge — NO dark void strip!)
  const borderFade = isNight ? 'rgba(10, 18, 34, 0.45)' : 'rgba(34, 62, 32, 0.24)';
  ctx.fillStyle = borderFade;
  ctx.fillRect(0, 0, WORLD_WIDTH, 42);
  ctx.fillRect(0, WORLD_HEIGHT - 42, WORLD_WIDTH, 42);
  ctx.fillRect(0, 0, 42, WORLD_HEIGHT);
  ctx.fillRect(WORLD_WIDTH - 42, 0, 42, WORLD_HEIGHT);
  ctx.strokeStyle = isNight ? 'rgba(92, 122, 152, 0.45)' : 'rgba(54, 72, 52, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, WORLD_WIDTH - 84, WORLD_HEIGHT - 84);

  // 2. Textured Sandstone Sidewalks & Raised Curbs
  const plazaPat = assets?.plazaTile ? ctx.createPattern(assets.plazaTile, 'repeat') : null;
  for (const r of ROADS) {
    if (r.orientation === 'plaza') {
      // Soft drop edge
      ctx.fillStyle = isNight ? 'rgba(8, 12, 22, 0.4)' : 'rgba(42, 38, 30, 0.22)';
      rr(ctx, r.x - 14, r.y - 10, r.w + 32, r.h + 32, 30);
      ctx.fill();
      ctx.fillStyle = plazaPat || (isNight ? '#4B556C' : '#DDD0B4');
      rr(ctx, r.x - 14, r.y - 14, r.w + 28, r.h + 28, 30);
      ctx.fill();
      if (isNight) {
        ctx.fillStyle = 'rgba(14, 24, 48, 0.70)';
        rr(ctx, r.x - 14, r.y - 14, r.w + 28, r.h + 28, 30);
        ctx.fill();
      }
      ctx.strokeStyle = isNight ? '#68748F' : '#9E8B6C';
      ctx.lineWidth = 3.5;
      rr(ctx, r.x - 14, r.y - 14, r.w + 28, r.h + 28, 30);
      ctx.stroke();
    } else {
      ctx.fillStyle = isNight ? '#475066' : '#E5DAC2';
      rr(ctx, r.x - 16, r.y - 16, r.w + 32, r.h + 32, 14);
      ctx.fill();
      ctx.strokeStyle = isNight ? '#283042' : '#A89B81';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Paving slab joint lines
      ctx.strokeStyle = isNight ? 'rgba(20, 26, 40, 0.36)' : 'rgba(130, 118, 96, 0.28)';
      ctx.lineWidth = 1.4;
      if (r.orientation === 'horizontal') {
        for (let sx = r.x; sx < r.x + r.w; sx += 44) {
          ctx.beginPath();
          ctx.moveTo(sx, r.y - 16);
          ctx.lineTo(sx, r.y);
          ctx.moveTo(sx, r.y + r.h);
          ctx.lineTo(sx, r.y + r.h + 16);
          ctx.stroke();
        }
      } else {
        for (let sy = r.y; sy < r.y + r.h; sy += 44) {
          ctx.beginPath();
          ctx.moveTo(r.x - 16, sy);
          ctx.lineTo(r.x, sy);
          ctx.moveTo(r.x + r.w, sy);
          ctx.lineTo(r.x + r.w + 16, sy);
          ctx.stroke();
        }
      }
    }
  }

  // 3. REAL TEXTURED UNIVERSITY ASPHALT ROADS + COURTYARD PLAZA
  const asphaltPat = assets?.asphaltTile ? ctx.createPattern(assets.asphaltTile, 'repeat') : null;
  for (const r of ROADS) {
    if (r.orientation === 'plaza') {
      ctx.save();
      rr(ctx, r.x, r.y, r.w, r.h, 22);
      ctx.clip();
      ctx.fillStyle = plazaPat || '#EBDDC2';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (isNight) {
        ctx.fillStyle = 'rgba(14, 24, 48, 0.68)';
        ctx.fillRect(r.x, r.y, r.w, r.h);
      } else {
        ctx.fillStyle = 'rgba(255, 244, 214, 0.14)';
        ctx.fillRect(r.x, r.y, r.w, r.h);
      }
      ctx.restore();

      // Refined subtle stone inlay ring around the ornate illustrated fountain (no harsh coral dashes!)
      ctx.strokeStyle = isNight ? 'rgba(94, 138, 174, 0.55)' : 'rgba(168, 138, 96, 0.58)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, FOUNTAIN_CENTER.radius + 40, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = isNight ? 'rgba(232, 192, 108, 0.32)' : 'rgba(210, 178, 128, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, FOUNTAIN_CENTER.radius + 31, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.save();
      ctx.fillStyle = asphaltPat || (isNight ? '#282F41' : '#535A69');
      ctx.fillRect(r.x, r.y, r.w, r.h);
      // Light/dark tint over aggregate texture
      ctx.fillStyle = isNight ? 'rgba(12, 18, 34, 0.54)' : 'rgba(24, 30, 42, 0.16)';
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Curb drop shadow + subtle tire wear bands + roadside storm drains
      ctx.fillStyle = isNight ? 'rgba(8, 12, 22, 0.42)' : 'rgba(24, 30, 40, 0.24)';
      if (r.orientation === 'horizontal') {
        ctx.fillRect(r.x, r.y, r.w, 6);
        ctx.fillRect(r.x, r.y + r.h - 6, r.w, 6);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        ctx.fillRect(r.x, r.y + r.h * 0.24, r.w, 13);
        ctx.fillRect(r.x, r.y + r.h * 0.68, r.w, 13);
        ctx.fillStyle = isNight ? '#19202F' : '#353C4A';
        for (let gx = r.x + 140; gx < r.x + r.w - 100; gx += 320) {
          ctx.fillRect(gx, r.y + 4, 20, 8);
          ctx.fillRect(gx, r.y + r.h - 12, 20, 8);
        }
      } else {
        ctx.fillRect(r.x, r.y, 6, r.h);
        ctx.fillRect(r.x + r.w - 6, r.y, 6, r.h);
      }

      // Soft non-intrusive warm dashed center line
      ctx.strokeStyle = isNight ? 'rgba(244, 185, 66, 0.30)' : 'rgba(255, 245, 214, 0.44)';
      ctx.lineWidth = r.routeId === 'main_avenue' ? 3 : 2;
      ctx.setLineDash([20, 22]);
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
      ctx.restore();
    }
  }

  // Crisp zebra crosswalks aligned strictly inside road curbs
  const drawCrosswalk = (x: number, y: number, vertical: boolean) => {
    ctx.fillStyle = isNight ? 'rgba(220, 228, 242, 0.42)' : 'rgba(255, 252, 244, 0.80)';
    for (let i = 0; i < 5; i++) {
      if (vertical) ctx.fillRect(x, y + i * 24, 28, 12);
      else ctx.fillRect(x + i * 19, y, 11, 28);
    }
  };
  drawCrosswalk(918, 738, true);
  drawCrosswalk(1456, 738, true);
  drawCrosswalk(386, 686, false);
  drawCrosswalk(1926, 686, false);

  // Subtle painted parking bays beside Hostel
  ctx.strokeStyle = isNight ? 'rgba(210, 220, 235, 0.28)' : 'rgba(255, 252, 244, 0.58)';
  ctx.lineWidth = 2;
  for (let px = 1580; px <= 1690; px += 28) {
    ctx.beginPath();
    ctx.moveTo(px, 1126);
    ctx.lineTo(px, 1152);
    ctx.stroke();
  }

  // Subdued lower-lane road labels (never interfere with center dashes or player!)
  ctx.save();
  ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isNight ? 'rgba(244, 185, 66, 0.44)' : 'rgba(255, 250, 235, 0.66)';
  ctx.fillText('MAIN AVENUE  •  FAST & INTENSE', 670, 842);
  ctx.fillText('MAIN AVENUE  •  HIGH REWARD', 1730, 842);
  ctx.fillText('LIBRARY LANE', 670, 466);
  ctx.fillText('HOSTEL ROAD  •  SAFER ROUTE', 675, 1208);
  ctx.restore();

  // 4. ORNATE ILLUSTRATED QUAD FOUNTAIN (with turquoise night glow!)
  ctx.save();
  ctx.fillStyle = isNight ? 'rgba(8, 12, 24, 0.46)' : 'rgba(27,34,48,0.22)';
  ctx.beginPath();
  ctx.ellipse(FOUNTAIN_CENTER.x + 8, FOUNTAIN_CENTER.y + 16, FOUNTAIN_CENTER.radius + 14, FOUNTAIN_CENTER.radius + 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isNight) {
    const fg = ctx.createRadialGradient(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, 12, FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, 130);
    fg.addColorStop(0, 'rgba(67, 214, 232, 0.44)');
    fg.addColorStop(1, 'rgba(67, 214, 232, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, 130, 0, Math.PI * 2);
    ctx.fill();
  }

  if (assets?.fountain) {
    const fw = 176;
    const fh = 152;
    ctx.drawImage(assets.fountain, FOUNTAIN_CENTER.x - fw / 2, FOUNTAIN_CENTER.y - fh / 2 - 6, fw, fh);
    if (isNight) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(22, 48, 80, 0.20)';
      ctx.fillRect(FOUNTAIN_CENTER.x - fw / 2, FOUNTAIN_CENTER.y - fh / 2 - 6, fw, fh);
      ctx.globalCompositeOperation = 'source-over';
    }
  } else {
    ctx.fillStyle = isNight ? '#5C667E' : '#D5CBB8';
    ctx.beginPath();
    ctx.arc(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, FOUNTAIN_CENTER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3DA7C4';
    ctx.beginPath();
    ctx.arc(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, FOUNTAIN_CENTER.radius - 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Outdoor café patio umbrella tables in front of Cafeteria
  for (const [ux, uy] of [[290, 1245], [520, 1245]]) {
    ctx.fillStyle = 'rgba(18, 24, 38, 0.26)';
    ctx.beginPath();
    ctx.ellipse(ux + 5, uy + 6, 22, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNight ? '#87442E' : '#E85D3F';
    ctx.beginPath();
    ctx.arc(ux, uy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1B2230';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFF6E5';
    ctx.beginPath();
    ctx.moveTo(ux, uy);
    ctx.arc(ux, uy, 19, 0, Math.PI * 0.5);
    ctx.closePath();
    ctx.moveTo(ux, uy);
    ctx.arc(ux, uy, 19, Math.PI, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F4B942';
    ctx.beginPath();
    ctx.arc(ux, uy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Campus props (benches, lamps, boards, dustbins, bikes, signs, bushes)
  for (const p of PROPS) {
    if (p.kind === 'bench') {
      ctx.fillStyle = 'rgba(18, 24, 38, 0.24)';
      rr(ctx, p.x - 24, p.y - 4, 52, 18, 4);
      ctx.fill();
      ctx.fillStyle = isNight ? '#6E4C3A' : '#B57442';
      rr(ctx, p.x - 27, p.y - 11, 54, 17, 4);
      ctx.fill();
      ctx.strokeStyle = '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.strokeStyle = isNight ? '#4A3122' : '#804D29';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(p.x - 25, p.y - 5.5);
      ctx.lineTo(p.x + 25, p.y - 5.5);
      ctx.moveTo(p.x - 25, p.y);
      ctx.lineTo(p.x + 25, p.y);
      ctx.stroke();
      ctx.fillStyle = '#2B3549';
      ctx.fillRect(p.x - 22, p.y - 11, 4.5, 17);
      ctx.fillRect(p.x + 17.5, p.y - 11, 4.5, 17);
    } else if (p.kind === 'dustbin') {
      ctx.fillStyle = isNight ? '#275961' : '#2A9D8F';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#19202E';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'bike_rack') {
      ctx.strokeStyle = isNight ? '#7E8BA3' : '#404B5E';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.strokeRect(p.x - 24 + i * 14, p.y - 10, 6, 20);
      }
      for (const bx of [p.x - 20, p.x + 6]) {
        ctx.strokeStyle = bx < p.x ? '#E85D3F' : '#1F9D8F';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(bx, p.y - 16);
        ctx.lineTo(bx + 2, p.y + 12);
        ctx.stroke();
        ctx.strokeStyle = '#1B2230';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(bx - 5, p.y - 14);
        ctx.lineTo(bx + 7, p.y - 14);
        ctx.stroke();
      }
    } else if (p.kind === 'notice_board') {
      ctx.fillStyle = '#6E492D';
      rr(ctx, p.x - 24, p.y - 20, 48, 26, 4);
      ctx.fill();
      ctx.strokeStyle = '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#F6EFE2';
      ctx.fillRect(p.x - 18, p.y - 14, 13, 15);
      ctx.fillStyle = '#F4B942';
      ctx.fillRect(p.x - 1, p.y - 14, 11, 10);
      ctx.fillStyle = '#E85D3F';
      ctx.fillRect(p.x + 12, p.y - 13, 7, 13);
      ctx.fillStyle = '#4A311E';
      ctx.fillRect(p.x - 18, p.y + 6, 5, 10);
      ctx.fillRect(p.x + 13, p.y + 6, 5, 10);
    } else if (p.kind === 'sign') {
      ctx.fillStyle = isNight ? '#1E3E52' : '#1F7A8C';
      rr(ctx, p.x - 44, p.y - 21, 88, 21, 5);
      ctx.fill();
      ctx.strokeStyle = isNight ? '#7FD1E0' : '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.label || '', p.x, p.y - 10.5);
      ctx.fillStyle = '#333C4F';
      ctx.fillRect(p.x - 2.5, p.y, 5, 12);
    } else if (p.kind === 'bush') {
      ctx.fillStyle = 'rgba(18, 24, 38, 0.24)';
      ctx.beginPath();
      ctx.ellipse(p.x + 3, p.y + 10, 26, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isNight ? '#193B34' : '#3E8242';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 25, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x - 13, p.y + 4, 15, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + 13, p.y + 3, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isNight ? '#102420' : '#254F27';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = isNight ? '#285E50' : '#65B55F';
      ctx.beginPath();
      ctx.ellipse(p.x - 5, p.y - 5, 11, 6, -0.2, 0, Math.PI * 2);
      ctx.fill();
      if ((p.variant ?? 0) === 1) {
        ctx.fillStyle = isNight ? '#C98A9E' : '#FFD1DF';
        ctx.beginPath();
        ctx.arc(p.x - 9, p.y - 2, 2.8, 0, Math.PI * 2);
        ctx.arc(p.x + 8, p.y - 4, 2.8, 0, Math.PI * 2);
        ctx.arc(p.x + 2, p.y + 4, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.kind === 'lamp') {
      if (isNight) {
        const g = ctx.createRadialGradient(p.x, p.y + 6, 8, p.x, p.y + 6, 155);
        g.addColorStop(0, 'rgba(255, 224, 142, 0.46)');
        g.addColorStop(0.45, 'rgba(244, 185, 66, 0.16)');
        g.addColorStop(1, 'rgba(244, 185, 66, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y + 6, 155, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#252E40';
      ctx.fillRect(p.x - 3, p.y - 31, 6, 37);
      ctx.beginPath();
      ctx.arc(p.x, p.y + 6, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isNight ? '#FFEFA8' : '#FFF8E0';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 33, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1B2230';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#252E40';
      ctx.beginPath();
      ctx.moveTo(p.x - 10, p.y - 39);
      ctx.lineTo(p.x, p.y - 47);
      ctx.lineTo(p.x + 10, p.y - 39);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 6. HAND-PAINTED STUDIO-ILLUSTRATED CAMPUS BUILDINGS!
  for (const b of BUILDINGS) {
    drawIllustratedBuilding(ctx, b, isNight, assets?.buildings[b.style]);
  }

  // Gentle moonlight blue depth tint across entire canvas (never opaque black!)
  if (isNight) {
    ctx.fillStyle = 'rgba(14, 24, 48, 0.14)';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }

  return canvas;
}

function drawIllustratedBuilding(
  ctx: CanvasRenderingContext2D,
  b: BuildingDef,
  isNight: boolean,
  sprite?: HTMLImageElement | HTMLCanvasElement | null
): void {
  const outline = '#1A202E';

  // Soft ambient-occlusion ground shadow (NO hard black pill bar!)
  ctx.save();
  const shGrad = ctx.createRadialGradient(
    b.x + b.w * 0.5,
    b.y + b.h + 4,
    b.w * 0.12,
    b.x + b.w * 0.5,
    b.y + b.h + 4,
    b.w * 0.56
  );
  shGrad.addColorStop(0, isNight ? 'rgba(6, 12, 24, 0.42)' : 'rgba(24, 34, 48, 0.22)');
  shGrad.addColorStop(1, 'rgba(6, 12, 24, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(b.x + b.w * 0.5, b.y + b.h + 8, b.w * 0.58, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (sprite) {
    const iw = sprite instanceof HTMLImageElement ? sprite.naturalWidth || sprite.width : sprite.width;
    const ih = sprite instanceof HTMLImageElement ? sprite.naturalHeight || sprite.height : sprite.height;
    const aspect = iw / Math.max(1, ih);

    // Preserve exact aspect ratio while grounding bottom-center firmly on the building footprint!
    let dw = b.w + 32;
    let dh = dw / aspect;
    const maxH = b.style === 'hostel' ? 320 : b.style === 'pavilion' ? 210 : 300;
    if (dh > maxH) {
      dh = maxH;
      dw = dh * aspect;
    }

    const dx = b.x + (b.w - dw) / 2;
    const dy = b.y + b.h - dh + 8;

    // Draw into temp canvas if night so moonlight tint respects transparency cleanly
    if (isNight) {
      const tmp = document.createElement('canvas');
      tmp.width = Math.ceil(dw);
      tmp.height = Math.ceil(dh);
      const tctx = tmp.getContext('2d')!;
      tctx.drawImage(sprite, 0, 0, dw, dh);
      tctx.globalCompositeOperation = 'source-atop';
      tctx.fillStyle = 'rgba(24, 42, 78, 0.44)';
      tctx.fillRect(0, 0, dw, dh);
      ctx.drawImage(tmp, dx, dy);

      // Warm golden window & entrance glows aligned across illustrated building facades!
      const glowRGB = b.style === 'lab' ? '92, 232, 224' : '255, 206, 108';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Entrance lantern + doorway glow pool
      const dg = ctx.createRadialGradient(b.doorX, b.y + b.h - 22, 6, b.doorX, b.y + b.h - 10, 118);
      dg.addColorStop(0, `rgba(${glowRGB}, 0.55)`);
      dg.addColorStop(0.5, `rgba(${glowRGB}, 0.18)`);
      dg.addColorStop(1, `rgba(${glowRGB}, 0)`);
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(b.doorX, b.y + b.h - 10, 118, 0, Math.PI * 2);
      ctx.fill();

      // Left & right wing glowing window soft halos!
      const wingCols = b.style === 'pavilion' ? [0] : [-0.36, -0.22, 0.22, 0.36];
      const winY = b.y + b.h - dh * 0.34;
      for (const frac of wingCols) {
        const wx = b.x + b.w * (0.5 + frac);
        const wg = ctx.createRadialGradient(wx, winY, 4, wx, winY, 46);
        wg.addColorStop(0, `rgba(${glowRGB}, 0.44)`);
        wg.addColorStop(1, `rgba(${glowRGB}, 0)`);
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(wx, winY, 46, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle rooftop skylight / dome glow on Library & Classroom
      if (b.style === 'library' || b.style === 'classroom') {
        const sg = ctx.createRadialGradient(b.x + b.w * 0.5, b.y + b.h - dh * 0.72, 10, b.x + b.w * 0.5, b.y + b.h - dh * 0.72, 92);
        sg.addColorStop(0, 'rgba(255, 206, 112, 0.38)');
        sg.addColorStop(1, 'rgba(255, 206, 112, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.5, b.y + b.h - dh * 0.72, 92, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      ctx.drawImage(sprite, dx, dy, dw, dh);
    }

    // Crisp campus nameplate placed cleanly BELOW stone steps so doors stay fully unobstructed!
    const signW = Math.min(180, b.signText.length * 10.5 + 34);
    const sx = b.doorX - signW / 2;
    const sy = b.y + b.h + 14;
    ctx.fillStyle = isNight ? '#192236' : '#FFFDF6';
    rr(ctx, sx, sy, signW, 24, 6);
    ctx.fill();
    ctx.strokeStyle = isNight ? b.accentColor : outline;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = b.accentColor;
    ctx.fillRect(sx + 6, sy + 5, 4, 14);
    ctx.fillStyle = isNight ? '#FFFDF8' : '#1B2230';
    ctx.font = 'bold 11px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.signText, b.doorX + 2, sy + 12.5);
    return;
  }

  // Fallback architectural block if an image ever fails to load
  ctx.fillStyle = isNight ? b.roofColorNight : b.roofColorDay;
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3;
  ctx.stroke();
}
