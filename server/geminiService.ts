import { GoogleGenAI, Type } from '@google/genai';
import {
  APPROVED_ENEMIES,
  APPROVED_ICONS,
  APPROVED_LOCATIONS,
  APPROVED_ROUTES,
  APPROVED_THEMES,
  type ApprovedTheme,
  validateDifficultyModifier,
  validateGroupChatThread,
  validateIncomingMessages,
  validateInsightText,
  validateMissionAdaptation,
  type ValidatedDifficultyModifier,
  type ValidatedGroupChatThread,
  type ValidatedIncomingMessage,
  type ValidatedMissionAdaptation,
} from './geminiSchemas.js';
import {
  computeLocalDifficultyServer,
  getLocalIncomingMessages,
  getLocalMission,
  pickLocalGroupChat,
} from './fallbackContent.js';

const DEFAULT_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 9000;
const CACHE_TTL_MS = 5 * 60 * 1000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();
const requestTimestamps: number[] = [];
const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_MIN = 25;

const PLACEHOLDER_KEYS = new Set([
  'your_google_ai_studio_api_key',
  'PASTE_YOUR_API_KEY_HERE',
  'YOUR_API_KEY',
  'replace_me',
]);

function getApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || PLACEHOLDER_KEYS.has(key) || key.length < 16) return null;
  return key;
}

export function getConfiguredModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

export function isGeminiConfigured(): boolean {
  return getApiKey() !== null;
}

function getCache<T>(key: string): T | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return null;
  }
  return hit.value as T;
}

function setCache<T>(key: string, value: T): void {
  if (cache.size > 80) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function checkRateLimit(): boolean {
  const now = Date.now();
  while (requestTimestamps.length > 0 && now - requestTimestamps[0] > RATE_LIMIT_WINDOW_MS) {
    requestTimestamps.shift();
  }
  if (requestTimestamps.length >= MAX_REQUESTS_PER_MIN) return false;
  requestTimestamps.push(now);
  return true;
}

async function generateStructuredJson(prompt: string, schema: unknown): Promise<unknown | null> {
  const apiKey = getApiKey();
  if (!apiKey || !checkRateLimit()) return null;

  const model = getConfiguredModel();
  const client = new GoogleGenAI({ apiKey });

  for (let attempt = 0; attempt < 2; attempt++) {
    const timer = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), REQUEST_TIMEOUT_MS)
    );
    try {
      const call = client.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema as never,
          temperature: 0.75,
          thinkingConfig: { thinkingBudget: 0 },
        },
      });
      const response = await Promise.race([call, timer]);
      const text = response?.text;
      if (!text || text.length > 10_000) {
        console.warn('[gemini] empty or oversized response');
        return null;
      }
      return JSON.parse(text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'unknown';
      const safeReason = msg.toLowerCase().includes('timeout')
        ? 'timeout'
        : msg.toLowerCase().includes('429') || msg.toLowerCase().includes('quota')
          ? 'rate_limit'
          : 'request_error';
      if (attempt === 1) {
        console.warn(`[gemini] fallback after ${safeReason}`);
        return null;
      }
    }
  }
  return null;
}

export async function generateMission(
  levelNumber: number
): Promise<{ mission: ValidatedMissionAdaptation; source: 'gemini' | 'local' }> {
  const { mission: local, location } = getLocalMission(levelNumber);
  const cacheKey = `mission:${levelNumber}`;
  const cached = getCache<{ mission: ValidatedMissionAdaptation; source: 'gemini' | 'local' }>(cacheKey);
  if (cached) return cached;

  if (!isGeminiConfigured()) {
    return { mission: local, source: 'local' };
  }

  const prompt = `You are the Mission Director for PINGBOUND, a funny indie action-adventure game on a university campus where everyday student distractions become monsters.
Adapt Level ${levelNumber} ("${local.title}", located at "${location}").
Keep it playful, concise, and grounded in campus life.
Use ONLY approved locations (${APPROVED_LOCATIONS.join(', ')}), routes (${APPROVED_ROUTES.join(', ')}), and enemies (${APPROVED_ENEMIES.join(', ')}).
Return JSON matching the schema.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING },
      subtitle: { type: Type.STRING },
      description: { type: Type.STRING },
      requiredCollectibles: { type: Type.INTEGER },
      location: { type: Type.STRING, enum: [...APPROVED_LOCATIONS] },
      preferredRoute: { type: Type.STRING, enum: [...APPROVED_ROUTES] },
      enemyPool: { type: Type.ARRAY, items: { type: Type.STRING, enum: [...APPROVED_ENEMIES] } },
    },
    required: ['title', 'subtitle', 'description', 'requiredCollectibles', 'location', 'preferredRoute', 'enemyPool'],
  };

  const raw = await generateStructuredJson(prompt, schema);
  const validated = validateMissionAdaptation(raw, location);
  if (!validated) {
    return { mission: local, source: 'local' };
  }
  const result = { mission: validated, source: 'gemini' as const };
  setCache(cacheKey, result);
  return result;
}

export async function generateGroupChat(params: {
  levelNumber: number;
  forceTheme?: ApprovedTheme;
}): Promise<{ thread: ValidatedGroupChatThread; source: 'gemini' | 'local' }> {
  const desiredTheme: ApprovedTheme =
    params.forceTheme && APPROVED_THEMES.includes(params.forceTheme)
      ? params.forceTheme
      : Math.random() < 0.6
        ? 'travel'
        : (['project', 'gaming', 'food', 'festival', 'casual'][
            Math.floor(Math.random() * 5)
          ] as ApprovedTheme);

  if (!isGeminiConfigured()) {
    return { thread: pickLocalGroupChat(params.forceTheme), source: 'local' };
  }

  const prompt = `Generate a funny, believable university student incoming group-chat burst for PINGBOUND (Level ${params.levelNumber}).
Theme: "${desiredTheme}".
Incoming messages ONLY (no player replies, no real brand names, fictional student names like Kabir, Rohan, Mira, Tanya, Dev, Riya).
If theme is "travel", make it a classic chaotic Goa/weekend getaway plan with 6-9 participants and 4-6 messages including changing dates, pending tickets, someone asking at home, or threatening to cancel.
Use senderIcon from: ${APPROVED_ICONS.join(', ')}.
Use senderColor as 6-digit hex like #1F9D8F or #E85D3F.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      groupName: { type: Type.STRING },
      theme: { type: Type.STRING, enum: [...APPROVED_THEMES] },
      participantCount: { type: Type.INTEGER },
      escalationReason: { type: Type.STRING },
      messages: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            senderName: { type: Type.STRING },
            senderIcon: { type: Type.STRING, enum: [...APPROVED_ICONS] },
            senderColor: { type: Type.STRING },
            text: { type: Type.STRING },
          },
          required: ['senderName', 'senderIcon', 'senderColor', 'text'],
        },
      },
    },
    required: ['groupName', 'theme', 'participantCount', 'escalationReason', 'messages'],
  };

  const raw = await generateStructuredJson(prompt, schema);
  const validated = validateGroupChatThread(raw);
  if (!validated) {
    return { thread: pickLocalGroupChat(params.forceTheme), source: 'local' };
  }
  return { thread: validated, source: 'gemini' };
}

export async function generateEncounterModifier(metrics: {
  levelNumber: number;
  healthPct: number;
  damageTaken: number;
  enemiesDefeated: number;
  maxCombo: number;
  waveReached: number;
}): Promise<{ modifier: ValidatedDifficultyModifier; source: 'gemini' | 'local' }> {
  const local = computeLocalDifficultyServer(metrics);
  if (!isGeminiConfigured()) {
    return { modifier: local, source: 'local' };
  }

  const prompt = `Adjust the next wave difficulty for PINGBOUND Level ${metrics.levelNumber}.
Actual player metrics: healthPct=${metrics.healthPct.toFixed(2)}, damageTaken=${metrics.damageTaken}, enemiesDefeated=${metrics.enemiesDefeated}, maxCombo=${metrics.maxCombo}, waveReached=${metrics.waveReached}.
Stay FAIR and bounded: spawnCountDelta in [-2, 3], enemySpeedScale in [0.85, 1.15], eliteChanceBonus in [-0.1, 0.2].
Choose preferredRoute from (${APPROVED_ROUTES.join(', ')}) and preferredEnemyMix from (${APPROVED_ENEMIES.join(', ')}).`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      spawnCountDelta: { type: Type.INTEGER },
      enemySpeedScale: { type: Type.NUMBER },
      eliteChanceBonus: { type: Type.NUMBER },
      preferredRoute: { type: Type.STRING, enum: [...APPROVED_ROUTES] },
      preferredEnemyMix: { type: Type.ARRAY, items: { type: Type.STRING, enum: [...APPROVED_ENEMIES] } },
      reason: { type: Type.STRING },
    },
    required: ['spawnCountDelta', 'enemySpeedScale', 'eliteChanceBonus', 'reason'],
  };

  const raw = await generateStructuredJson(prompt, schema);
  const validated = validateDifficultyModifier(raw);
  if (!validated) {
    return { modifier: local, source: 'local' };
  }
  return { modifier: validated, source: 'gemini' };
}

export async function generateInsight(stats: {
  levelNumber: number;
  levelTitle: string;
  completionTimeSec: number;
  enemiesDefeated: number;
  collectiblesGathered: number;
  bossDefeated: string;
  maxCombo: number;
  damageTaken: number;
  score: number;
}): Promise<{ insight: string; source: 'gemini' | 'local' }> {
  const fallback =
    stats.damageTaken <= 15
      ? `Clean run! Only ${stats.damageTaken} damage taken while clearing ${stats.enemiesDefeated} distractions and ${stats.bossDefeated}.`
      : stats.maxCombo >= 8
        ? `Your ${stats.maxCombo}x combo shredded the campus — even ${stats.bossDefeated} couldn't derail your focus.`
        : `Cleared ${stats.levelTitle} in ${Math.round(stats.completionTimeSec)}s with ${stats.enemiesDefeated} distractions defeated.`;

  if (!isGeminiConfigured()) {
    return { insight: fallback, source: 'local' };
  }

  const prompt = `Write ONE short, witty, encouraging sentence (max 180 chars) reacting to this REAL PINGBOUND level result. Do NOT invent numbers or events not listed here:
Level ${stats.levelNumber} "${stats.levelTitle}", time=${Math.round(stats.completionTimeSec)}s, enemiesDefeated=${stats.enemiesDefeated}, boss="${stats.bossDefeated}", maxCombo=${stats.maxCombo}, damageTaken=${stats.damageTaken}, score=${stats.score}.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      insight: { type: Type.STRING },
    },
    required: ['insight'],
  };

  const raw = await generateStructuredJson(prompt, schema);
  const validated = validateInsightText(raw);
  if (!validated) {
    return { insight: fallback, source: 'local' };
  }
  return { insight: validated, source: 'gemini' };
}

export async function generateIncomingMessages(params: {
  levelNumber: number;
  enemyType: string;
}): Promise<{ messages: ValidatedIncomingMessage[]; source: 'gemini' | 'local' }> {
  const safeType = APPROVED_ENEMIES.includes(params.enemyType as (typeof APPROVED_ENEMIES)[number])
    ? params.enemyType
    : 'ping_sprite';
  const cacheKey = `msgs:${params.levelNumber}:${safeType}`;
  const cached = getCache<{ messages: ValidatedIncomingMessage[]; source: 'gemini' | 'local' }>(cacheKey);
  if (cached) return cached;

  if (!isGeminiConfigured()) {
    return { messages: getLocalIncomingMessages(safeType), source: 'local' };
  }

  const prompt = `Generate 4 short, funny, relatable incoming student distraction messages for PINGBOUND Level ${params.levelNumber} matching enemy type "${safeType}".
Match category to enemy:
- ping_sprite: notification alerts
- heartbound: sweet/playful relationship check-ins (not toxic)
- fomo_runner: gaming/pizza/spontaneous plans
- scroll_slime: reels/short-form videos
- group_chat_gremlin: casual/travel/project group messages (60% travel theme)
- fomo_beast: urgent hangout FOMO
- group_chat_hydra: chaotic multi-person project/trip thread
Incoming messages ONLY (no player replies, no real brand names). senderColor must be 6-digit hex.`;

  const schema = {
    type: Type.OBJECT,
    properties: {
      messages: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            senderName: { type: Type.STRING },
            senderIcon: { type: Type.STRING, enum: [...APPROVED_ICONS] },
            senderColor: { type: Type.STRING },
            text: { type: Type.STRING },
            category: {
              type: Type.STRING,
              enum: [
                'notification',
                'relationship',
                'gaming',
                'food',
                'scroll',
                'academic',
                'project',
                'weekend',
                'travel',
                'festival',
              ],
            },
            groupName: { type: Type.STRING },
          },
          required: ['senderName', 'senderIcon', 'senderColor', 'text', 'category'],
        },
      },
    },
    required: ['messages'],
  };

  const raw = await generateStructuredJson(prompt, schema);
  const validated = validateIncomingMessages(raw);
  if (!validated) {
    return { messages: getLocalIncomingMessages(safeType), source: 'local' };
  }
  const result = { messages: validated, source: 'gemini' as const };
  setCache(cacheKey, result);
  return result;
}
