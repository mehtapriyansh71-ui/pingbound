// Server-side strict validation & approved IDs for Gemini structured outputs.
// Never let unvalidated AI output enter game state or spawn unknown entities.

export const APPROVED_LOCATIONS = [
  'library',
  'hostel',
  'classroom',
  'lab',
  'cafeteria',
  'quad',
  'grounds',
] as const;

export const APPROVED_ENEMIES = [
  'ping_sprite',
  'heartbound',
  'fomo_runner',
  'scroll_slime',
  'group_chat_gremlin',
  'fomo_beast',
  'group_chat_hydra',
] as const;

export const APPROVED_BOSSES = [
  'ping_swarm_captain',
  'cancelled_trip',
  'scroll_slime_king',
  'group_chat_hydra_boss',
  'notification_overlord',
] as const;

export const APPROVED_ROUTES = ['main_avenue', 'library_lane', 'hostel_road'] as const;

export const APPROVED_ICONS = [
  'bell',
  'heart',
  'gamepad',
  'pizza',
  'phone',
  'book',
  'laptop',
  'plane',
  'users',
  'party',
  'zap',
] as const;

export const APPROVED_THEMES = ['travel', 'project', 'gaming', 'food', 'festival', 'casual'] as const;

export type ApprovedEnemy = (typeof APPROVED_ENEMIES)[number];
export type ApprovedBoss = (typeof APPROVED_BOSSES)[number];
export type ApprovedLocation = (typeof APPROVED_LOCATIONS)[number];
export type ApprovedRoute = (typeof APPROVED_ROUTES)[number];
export type ApprovedIcon = (typeof APPROVED_ICONS)[number];
export type ApprovedTheme = (typeof APPROVED_THEMES)[number];

export interface ValidatedMissionAdaptation {
  title: string;
  subtitle: string;
  description: string;
  requiredCollectibles: number;
  location: ApprovedLocation;
  preferredRoute: ApprovedRoute;
  enemyPool: ApprovedEnemy[];
}

export interface ValidatedGroupChatMessage {
  senderName: string;
  senderIcon: ApprovedIcon;
  senderColor: string;
  text: string;
}

export interface ValidatedGroupChatThread {
  id: string;
  groupName: string;
  theme: ApprovedTheme;
  participantCount: number;
  classification: 'normal' | 'elite' | 'boss';
  approvedEnemyId: ApprovedEnemy | ApprovedBoss;
  escalationReason: string;
  messages: ValidatedGroupChatMessage[];
}

export interface ValidatedDifficultyModifier {
  spawnCountDelta: number;
  enemySpeedScale: number;
  eliteChanceBonus: number;
  preferredRoute?: ApprovedRoute;
  preferredEnemyMix?: ApprovedEnemy[];
  reason: string;
}

function cleanStr(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/[\r\n\t]+/g, ' ').trim();
  if (!trimmed) return null;
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen).trim() : trimmed;
}

function clampNum(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function isHexColor(s: unknown): s is string {
  return typeof s === 'string' && /^#[0-9a-fA-F]{6}$/.test(s);
}

export function validateMissionAdaptation(
  raw: unknown,
  fallbackLocation: ApprovedLocation
): ValidatedMissionAdaptation | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const title = cleanStr(o.title, 48);
  const subtitle = cleanStr(o.subtitle, 60);
  const description = cleanStr(o.description, 240);
  if (!title || !subtitle || !description) return null;

  const location = APPROVED_LOCATIONS.includes(o.location as ApprovedLocation)
    ? (o.location as ApprovedLocation)
    : fallbackLocation;
  const preferredRoute = APPROVED_ROUTES.includes(o.preferredRoute as ApprovedRoute)
    ? (o.preferredRoute as ApprovedRoute)
    : 'main_avenue';

  const rawPool = Array.isArray(o.enemyPool) ? o.enemyPool : [];
  const enemyPool = rawPool.filter((e): e is ApprovedEnemy =>
    APPROVED_ENEMIES.includes(e as ApprovedEnemy)
  );
  if (enemyPool.length === 0) return null;

  return {
    title,
    subtitle,
    description,
    requiredCollectibles: Math.round(clampNum(o.requiredCollectibles, 2, 5, 3)),
    location,
    preferredRoute,
    enemyPool: Array.from(new Set(enemyPool)).slice(0, 5),
  };
}

/**
 * Deterministic escalation validator for group-chat conversations.
 * Ensures a single casual mention like "Goa" does NOT automatically become a boss,
 * while genuine large high-activity unresolved travel threads escalate to cancelled_trip.
 */
export function validateGroupChatThread(raw: unknown): ValidatedGroupChatThread | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const groupName = cleanStr(o.groupName, 36);
  const theme = APPROVED_THEMES.includes(o.theme as ApprovedTheme)
    ? (o.theme as ApprovedTheme)
    : null;
  const escalationReason = cleanStr(o.escalationReason, 160) || 'Active campus chat thread.';
  if (!groupName || !theme) return null;

  const rawMsgs = Array.isArray(o.messages) ? o.messages : [];
  const messages: ValidatedGroupChatMessage[] = [];
  for (const m of rawMsgs.slice(0, 6)) {
    if (!m || typeof m !== 'object') continue;
    const mo = m as Record<string, unknown>;
    const senderName = cleanStr(mo.senderName, 28);
    const text = cleanStr(mo.text, 160);
    if (!senderName || !text) continue;
    const senderIcon = APPROVED_ICONS.includes(mo.senderIcon as ApprovedIcon)
      ? (mo.senderIcon as ApprovedIcon)
      : 'users';
    const senderColor = isHexColor(mo.senderColor) ? mo.senderColor : '#1F7A8C';
    messages.push({ senderName, senderIcon, senderColor, text });
  }
  if (messages.length === 0) return null;

  const participantCount = Math.round(clampNum(o.participantCount, 2, 50, 4));
  const combinedText = messages.map((m) => m.text.toLowerCase()).join(' ');
  const hasEscalationSignals =
    /(cancel|change|tomorrow|confirm|book|ticket|ask at home|still waiting|deadline|backend|submit|who is doing)/.test(
      combinedText
    );

  // Deterministic classification overrides AI if criteria aren't met
  let classification: 'normal' | 'elite' | 'boss' = 'normal';
  let approvedEnemyId: ApprovedEnemy | ApprovedBoss = 'group_chat_gremlin';

  if (theme === 'travel' && participantCount >= 6 && messages.length >= 4 && hasEscalationSignals) {
    classification = 'boss';
    approvedEnemyId = 'cancelled_trip';
  } else if (participantCount >= 5 && messages.length >= 3 && hasEscalationSignals) {
    classification = 'elite';
    approvedEnemyId = 'group_chat_hydra';
  } else if (theme === 'food' || theme === 'gaming') {
    classification = 'normal';
    approvedEnemyId = 'fomo_runner';
  } else {
    classification = 'normal';
    approvedEnemyId = 'group_chat_gremlin';
  }

  return {
    id: `gc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    groupName,
    theme,
    participantCount,
    classification,
    approvedEnemyId,
    escalationReason,
    messages,
  };
}

export function validateDifficultyModifier(raw: unknown): ValidatedDifficultyModifier | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const reason = cleanStr(o.reason, 160);
  if (!reason) return null;

  const preferredRoute = APPROVED_ROUTES.includes(o.preferredRoute as ApprovedRoute)
    ? (o.preferredRoute as ApprovedRoute)
    : undefined;

  const preferredEnemyMix = Array.isArray(o.preferredEnemyMix)
    ? Array.from(
        new Set(
          o.preferredEnemyMix.filter((e): e is ApprovedEnemy =>
            APPROVED_ENEMIES.includes(e as ApprovedEnemy)
          )
        )
      ).slice(0, 4)
    : undefined;

  return {
    spawnCountDelta: Math.round(clampNum(o.spawnCountDelta, -2, 3, 0)),
    enemySpeedScale: Number(clampNum(o.enemySpeedScale, 0.85, 1.15, 1).toFixed(2)),
    eliteChanceBonus: Number(clampNum(o.eliteChanceBonus, -0.1, 0.2, 0).toFixed(2)),
    preferredRoute,
    preferredEnemyMix: preferredEnemyMix && preferredEnemyMix.length ? preferredEnemyMix : undefined,
    reason,
  };
}

export function validateInsightText(raw: unknown): string | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.insight !== 'string') return null;
  const trimmed = o.insight.replace(/[\r\n\t]+/g, ' ').trim();
  if (!trimmed || trimmed.length > 220) return null;
  return trimmed;
}

export interface ValidatedIncomingMessage {
  senderName: string;
  senderTag: string;
  senderColor: string;
  senderIcon: ApprovedIcon;
  text: string;
  category:
    | 'notification'
    | 'relationship'
    | 'gaming'
    | 'food'
    | 'scroll'
    | 'academic'
    | 'project'
    | 'weekend'
    | 'travel'
    | 'festival';
  groupName?: string;
}

const APPROVED_MSG_CATEGORIES = [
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
] as const;

export function validateIncomingMessages(raw: unknown): ValidatedIncomingMessage[] | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const list = Array.isArray(o.messages) ? o.messages : [];
  const out: ValidatedIncomingMessage[] = [];
  for (const item of list.slice(0, 8)) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    const senderName = cleanStr(m.senderName, 28);
    const text = cleanStr(m.text, 150);
    if (!senderName || !text) continue;
    const senderIcon = APPROVED_ICONS.includes(m.senderIcon as ApprovedIcon)
      ? (m.senderIcon as ApprovedIcon)
      : 'bell';
    const senderColor = isHexColor(m.senderColor) ? m.senderColor : '#E85D3F';
    const category = APPROVED_MSG_CATEGORIES.includes(
      m.category as ValidatedIncomingMessage['category']
    )
      ? (m.category as ValidatedIncomingMessage['category'])
      : 'notification';
    const groupName = m.groupName ? cleanStr(m.groupName, 30) || undefined : undefined;
    out.push({
      senderName,
      senderTag: senderName
        .split(/\s+/)
        .map((s) => s[0])
        .join('')
        .slice(0, 2)
        .toUpperCase(),
      senderColor,
      senderIcon,
      text,
      category,
      groupName,
    });
  }
  return out.length > 0 ? out : null;
}
