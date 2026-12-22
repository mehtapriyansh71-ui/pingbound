import type {
  DifficultyModifier,
  EnemyType,
  GroupChatThread,
  IncomingMessage,
  LevelResult,
  MissionConfig,
  PlayerPerformanceMetrics,
} from '../types/game';
import { getMissionByLevel } from '../data/campaign';
import { LOCAL_GROUP_CHAT_THREADS } from '../data/messages';
import { clampDifficultyModifier, computeLocalDifficulty } from './DifficultyManager';

const CLIENT_TIMEOUT_MS = 10000;

async function postJson<T>(url: string, body: unknown): Promise<T | null> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), CLIENT_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface ApiStatus {
  configured: boolean;
  model: string;
  provider: 'google-gemini';
}

export async function checkGeminiStatus(): Promise<ApiStatus> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 2500);
  try {
    const res = await fetch('/api/health', { signal: ctrl.signal });
    if (!res.ok) return { configured: false, model: 'unconfigured', provider: 'google-gemini' };
    return (await res.json()) as ApiStatus;
  } catch {
    return { configured: false, model: 'unconfigured', provider: 'google-gemini' };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function requestMissionAdaptation(levelNumber: number): Promise<{
  mission: MissionConfig;
  source: 'gemini' | 'local';
}> {
  const base = getMissionByLevel(levelNumber);
  const res = await postJson<{ mission?: Partial<MissionConfig>; source?: 'gemini' | 'local' }>(
    '/api/mission',
    { levelNumber }
  );
  if (res?.mission && res.source === 'gemini') {
    return {
      source: 'gemini',
      mission: {
        ...base,
        title: res.mission.title || base.title,
        subtitle: res.mission.subtitle || base.subtitle,
        description: res.mission.description || base.description,
        requiredCollectibles:
          typeof res.mission.requiredCollectibles === 'number'
            ? Math.max(2, Math.min(5, Math.round(res.mission.requiredCollectibles)))
            : base.requiredCollectibles,
        source: 'gemini',
      },
    };
  }
  return { mission: { ...base, source: 'local' }, source: 'local' };
}

export async function requestIncomingMessages(params: {
  levelNumber: number;
  enemyType: EnemyType;
}): Promise<{
  messages: Array<Omit<IncomingMessage, 'id' | 'timestamp'>>;
  source: 'gemini' | 'local';
}> {
  const res = await postJson<{
    messages?: Array<Omit<IncomingMessage, 'id' | 'timestamp'>>;
    source?: 'gemini' | 'local';
  }>('/api/messages', params);
  if (res?.source === 'gemini' && Array.isArray(res.messages) && res.messages.length > 0) {
    return { messages: res.messages, source: 'gemini' };
  }
  return { messages: [], source: 'local' };
}

export async function requestGroupChatEvent(params: {
  levelNumber: number;
  forceTheme?: GroupChatThread['theme'];
}): Promise<GroupChatThread> {
  const res = await postJson<{ thread?: GroupChatThread; source?: 'gemini' | 'local' }>(
    '/api/group-chat',
    params
  );
  if (res?.thread && Array.isArray(res.thread.messages) && res.thread.messages.length > 0) {
    return { ...res.thread, source: res.source === 'gemini' ? 'gemini' : 'local' };
  }
  const pool = params.forceTheme
    ? LOCAL_GROUP_CHAT_THREADS.filter((t) => t.theme === params.forceTheme)
    : LOCAL_GROUP_CHAT_THREADS;
  const pick = pool[Math.floor(Math.random() * pool.length)] || LOCAL_GROUP_CHAT_THREADS[0];
  return { ...pick, source: 'local' };
}

export async function requestEncounterAdjustment(
  metrics: PlayerPerformanceMetrics
): Promise<DifficultyModifier> {
  const res = await postJson<{ modifier?: DifficultyModifier; source?: 'gemini' | 'local' }>(
    '/api/encounter',
    metrics
  );
  if (res?.modifier) {
    return clampDifficultyModifier({
      ...res.modifier,
      source: res.source === 'gemini' ? 'gemini' : 'local',
    });
  }
  return computeLocalDifficulty(metrics);
}

export async function requestLevelInsight(
  result: Omit<LevelResult, 'insightText' | 'insightSource'>
): Promise<{ text: string; source: 'gemini' | 'local' }> {
  const res = await postJson<{ insight?: string; source?: 'gemini' | 'local' }>('/api/insights', {
    levelNumber: result.levelNumber,
    levelTitle: result.levelTitle,
    completionTimeSec: result.completionTimeSec,
    enemiesDefeated: result.enemiesDefeated,
    collectiblesGathered: result.collectiblesGathered,
    bossDefeated: result.bossDefeated,
    maxCombo: result.maxCombo,
    damageTaken: result.damageTaken,
    score: result.score,
  });
  if (res?.insight && typeof res.insight === 'string') {
    return { text: res.insight, source: res.source === 'gemini' ? 'gemini' : 'local' };
  }
  // Honest deterministic local fallback grounded strictly in real stats
  if (result.damageTaken <= 15) {
    return {
      text: `Crisp run! Only ${result.damageTaken} damage taken while clearing ${result.enemiesDefeated} distractions and ${result.bossDefeated}.`,
      source: 'local',
    };
  }
  if (result.maxCombo >= 8) {
    return {
      text: `Your ${result.maxCombo}x combo shredded the wave — even ${result.bossDefeated} couldn't derail your focus.`,
      source: 'local',
    };
  }
  return {
    text: `You cleared ${result.levelTitle} in ${Math.round(result.completionTimeSec)}s with ${result.enemiesDefeated} distractions defeated.`,
    source: 'local',
  };
}
