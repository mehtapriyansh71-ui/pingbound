import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  generateEncounterModifier,
  generateGroupChat,
  generateIncomingMessages,
  generateInsight,
  generateMission,
  getConfiguredModel,
  isGeminiConfigured,
} from './geminiService.js';
import { APPROVED_THEMES, type ApprovedTheme } from './geminiSchemas.js';

const MAX_BODY_BYTES = 16 * 1024;

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  return new Promise((resolve) => {
    let bytes = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        req.destroy();
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        if (!text) return resolve({});
        const parsed = JSON.parse(text);
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null);
      } catch {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

export async function handleApiRequest(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const url = (req.url || '').split('?')[0];
  if (!url.startsWith('/api/')) return false;

  if (req.method === 'GET' && url === '/api/health') {
    sendJson(res, 200, {
      configured: isGeminiConfigured(),
      model: getConfiguredModel(),
      provider: 'google-gemini',
    });
    return true;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed' });
    return true;
  }

  const body = await readJsonBody(req);
  if (!body) {
    sendJson(res, 400, { error: 'Invalid JSON request body' });
    return true;
  }

  try {
    if (url === '/api/mission') {
      const levelNumber = typeof body.levelNumber === 'number' ? Math.max(1, Math.min(5, Math.floor(body.levelNumber))) : 1;
      const out = await generateMission(levelNumber);
      sendJson(res, 200, out);
      return true;
    }

    if (url === '/api/messages') {
      const levelNumber = typeof body.levelNumber === 'number' ? Math.max(1, Math.min(5, Math.floor(body.levelNumber))) : 1;
      const enemyType = typeof body.enemyType === 'string' ? body.enemyType.slice(0, 32) : 'ping_sprite';
      const out = await generateIncomingMessages({ levelNumber, enemyType });
      sendJson(res, 200, out);
      return true;
    }

    if (url === '/api/group-chat') {
      const levelNumber = typeof body.levelNumber === 'number' ? Math.max(1, Math.min(5, Math.floor(body.levelNumber))) : 1;
      const forceTheme = APPROVED_THEMES.includes(body.forceTheme as ApprovedTheme)
        ? (body.forceTheme as ApprovedTheme)
        : undefined;
      const out = await generateGroupChat({ levelNumber, forceTheme });
      sendJson(res, 200, out);
      return true;
    }

    if (url === '/api/encounter') {
      const out = await generateEncounterModifier({
        levelNumber: typeof body.levelNumber === 'number' ? Math.max(1, Math.min(5, Math.floor(body.levelNumber))) : 1,
        healthPct: typeof body.healthPct === 'number' ? Math.max(0, Math.min(1, body.healthPct)) : 0.7,
        damageTaken: typeof body.damageTaken === 'number' ? Math.max(0, Math.min(1000, body.damageTaken)) : 0,
        enemiesDefeated: typeof body.enemiesDefeated === 'number' ? Math.max(0, Math.min(1000, body.enemiesDefeated)) : 0,
        maxCombo: typeof body.maxCombo === 'number' ? Math.max(0, Math.min(500, body.maxCombo)) : 0,
        waveReached: typeof body.waveReached === 'number' ? Math.max(1, Math.min(10, body.waveReached)) : 1,
      });
      sendJson(res, 200, out);
      return true;
    }

    if (url === '/api/insights') {
      const out = await generateInsight({
        levelNumber: typeof body.levelNumber === 'number' ? Math.max(1, Math.min(5, Math.floor(body.levelNumber))) : 1,
        levelTitle: typeof body.levelTitle === 'string' ? body.levelTitle.slice(0, 60) : 'Campus Mission',
        completionTimeSec: typeof body.completionTimeSec === 'number' ? Math.max(0, body.completionTimeSec) : 0,
        enemiesDefeated: typeof body.enemiesDefeated === 'number' ? Math.max(0, body.enemiesDefeated) : 0,
        collectiblesGathered: typeof body.collectiblesGathered === 'number' ? Math.max(0, body.collectiblesGathered) : 0,
        bossDefeated: typeof body.bossDefeated === 'string' ? body.bossDefeated.slice(0, 60) : 'Campus Boss',
        maxCombo: typeof body.maxCombo === 'number' ? Math.max(0, body.maxCombo) : 0,
        damageTaken: typeof body.damageTaken === 'number' ? Math.max(0, body.damageTaken) : 0,
        score: typeof body.score === 'number' ? Math.max(0, body.score) : 0,
      });
      sendJson(res, 200, out);
      return true;
    }

    sendJson(res, 404, { error: 'Unknown API endpoint' });
    return true;
  } catch {
    sendJson(res, 500, { error: 'Internal server error' });
    return true;
  }
}
