// Core shared types for PINGBOUND

export type CharacterId = 'boy' | 'girl';
export type UiTheme = 'light' | 'dark';
export type EnvironmentPref = 'day' | 'night' | 'auto';
export type TimeOfDay = 'day' | 'night';

export type LocationId =
  | 'library'
  | 'hostel'
  | 'classroom'
  | 'lab'
  | 'cafeteria'
  | 'quad'
  | 'grounds';

export type RouteId = 'main_avenue' | 'library_lane' | 'hostel_road';

export type EnemyType =
  | 'ping_sprite'
  | 'heartbound'
  | 'fomo_runner'
  | 'scroll_slime'
  | 'group_chat_gremlin'
  | 'fomo_beast'
  | 'group_chat_hydra';

export type BossId =
  | 'ping_swarm_captain'
  | 'cancelled_trip'
  | 'scroll_slime_king'
  | 'group_chat_hydra_boss'
  | 'notification_overlord';

export type AbilityId =
  | 'focus_bolt'
  | 'quick_dash'
  | 'focus_pulse'
  | 'mute_shield'
  | 'time_bubble'
  | 'flow_state';

export type UpgradeId = 'reflection_shield' | 'chain_pulse' | 'deep_focus';

export type CollectibleKind =
  | 'research_paper'
  | 'project_file'
  | 'lecture_note'
  | 'circuit_component'
  | 'submission_packet'
  | 'focus_spark'
  | 'shield_energy'
  | 'speed_boost'
  | 'health_pickup';

export type MessageCategory =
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

export type EncounterTier = 'normal' | 'elite' | 'boss';

export interface IncomingMessage {
  id: string;
  senderName: string;
  senderTag: string; // Short 1-2 char monogram or emblem label
  senderColor: string;
  senderIcon: 'bell' | 'heart' | 'gamepad' | 'pizza' | 'phone' | 'book' | 'laptop' | 'plane' | 'users' | 'party' | 'zap';
  text: string;
  category: MessageCategory;
  groupName?: string;
  isBoss?: boolean;
  enemyId?: string;
  enemyType?: EnemyType | BossId;
  timestamp: number;
}

export interface GroupChatThread {
  id: string;
  groupName: string;
  theme: 'travel' | 'project' | 'gaming' | 'food' | 'festival' | 'casual';
  participantCount: number;
  classification: EncounterTier;
  approvedEnemyId: EnemyType | BossId;
  escalationReason: string;
  messages: Array<{
    senderName: string;
    senderIcon: IncomingMessage['senderIcon'];
    senderColor: string;
    text: string;
  }>;
  source: 'gemini' | 'local';
}

export interface MissionConfig {
  levelNumber: number;
  id: string;
  title: string;
  subtitle: string;
  description: string;
  location: LocationId;
  deliveryLocation: LocationId;
  defaultTimeOfDay: TimeOfDay;
  collectibleKind: CollectibleKind;
  collectibleLabel: string;
  requiredCollectibles: number;
  wavesBeforeBoss: number;
  bossId: BossId;
  bossTitle: string;
  bossSubtitle: string;
  bossLocation: LocationId;
  bossInterceptOnRoute?: boolean;
  unlockedAbilitiesOnStart: AbilityId[];
  unlocksAbilityOnComplete?: AbilityId;
  triggersUpgradeChoice?: boolean;
  availableRoutes: RouteId[];
  enemyPool: EnemyType[];
  source: 'gemini' | 'local';
}

export interface DamageEvent {
  timestamp: number;
  attackerId: string;
  attackerName: string;
  attackerType: EnemyType | BossId | 'hazard';
  isBoss: boolean;
  amount: number;
  message?: IncomingMessage;
  hazardLabel?: string;
  isLethal: boolean;
}

export interface DefeatReport {
  enemyName: string;
  enemyType: EnemyType | BossId | 'hazard';
  isBoss: boolean;
  isHazard: boolean;
  senderName?: string;
  senderColor?: string;
  senderIcon?: IncomingMessage['senderIcon'];
  messageText?: string;
  groupName?: string;
  levelNumber: number;
  levelTitle: string;
  enemiesDefeated: number;
  collectiblesGathered: number;
  collectiblesRequired: number;
  waveReached: number;
  totalWaves: number;
  timeSurvivedSec: number;
  score: number;
}

export interface LevelResult {
  levelNumber: number;
  levelTitle: string;
  completionTimeSec: number;
  enemiesDefeated: number;
  collectiblesGathered: number;
  collectiblesRequired: number;
  bossDefeated: string;
  score: number;
  maxCombo: number;
  damageTaken: number;
  focusSparks: number;
  newlyUnlockedAbility?: AbilityId;
  insightText?: string;
  insightSource?: 'gemini' | 'local';
  campaignFinished?: boolean;
}

export interface AudioSettings {
  masterVolume: number; // 0-1
  musicVolume: number; // 0-1
  sfxVolume: number; // 0-1
  muted: boolean;
}

export interface SaveData {
  version: number;
  selectedCharacter: CharacterId;
  uiTheme: UiTheme;
  environmentPref: EnvironmentPref;
  highestUnlockedLevel: number; // 1..5
  completedLevels: number[];
  unlockedAbilities: AbilityId[];
  selectedUpgrade: UpgradeId | null;
  bestScores: Record<number, number>;
  totalFocusSparks: number;
  audio: AudioSettings;
  reducedMotion: boolean;
  hasStartedCampaign: boolean;
}

export interface AbilityState {
  id: AbilityId;
  name: string;
  keyBind: string;
  description: string;
  unlocked: boolean;
  cooldownMs: number;
  remainingMs: number;
  activeMs: number;
}

export interface HudSnapshot {
  levelNumber: number;
  levelTitle: string;
  phase: 'explore' | 'collect' | 'deliver' | 'wave' | 'boss' | 'victory' | 'defeat';
  objectiveText: string;
  collectiblesGathered: number;
  collectiblesRequired: number;
  collectibleLabel: string;
  waveCurrent: number;
  waveTotal: number;
  enemiesAlive: number;
  health: number;
  maxHealth: number;
  shield: number;
  maxShield: number;
  combo: number;
  maxCombo: number;
  score: number;
  focusSparks: number;
  speedBoostActive: boolean;
  flowStateActive: boolean;
  abilities: AbilityState[];
  equippedSpecial: AbilityId | null;
  boss: {
    id: BossId;
    title: string;
    subtitle: string;
    hp: number;
    maxHp: number;
    phase: number;
  } | null;
  timeOfDay: TimeOfDay;
  activeRoute: string;
  currentLocation: string;
  aiSource: 'gemini' | 'local' | 'pending';
  paused: boolean;
  muted: boolean;
  elapsedSec: number;
  enemiesDefeated: number;
  interactPrompt: string | null;
}

export interface MinimapSnapshot {
  worldWidth: number;
  worldHeight: number;
  playerX: number;
  playerY: number;
  playerAngle: number;
  objectiveX: number | null;
  objectiveY: number | null;
  objectiveType: 'collectible' | 'delivery' | 'boss' | 'none';
  collectibles: Array<{ x: number; y: number; kind: CollectibleKind }>;
  enemies: Array<{ x: number; y: number; isBoss: boolean; isElite: boolean }>;
  hazardZones: Array<{ x: number; y: number; radius: number }>;
  spawnWarnings: Array<{ x: number; y: number }>;
}

export interface PlayerPerformanceMetrics {
  levelNumber: number;
  levelTitle: string;
  healthPct: number;
  damageTaken: number;
  enemiesDefeated: number;
  timeSec: number;
  dashUses: number;
  abilityUses: number;
  maxCombo: number;
  waveReached: number;
  bossDefeated: boolean;
}

export interface DifficultyModifier {
  spawnCountDelta: number; // -2 to +3
  enemySpeedScale: number; // 0.85 to 1.15
  eliteChanceBonus: number; // -0.1 to +0.2
  preferredRoute?: RouteId;
  preferredEnemyMix?: EnemyType[];
  reason: string;
  source: 'gemini' | 'local';
}

export interface CharacterVisualState {
  character: CharacterId;
  animState:
    | 'idle'
    | 'idle_alt'
    | 'walk'
    | 'run'
    | 'attack'
    | 'special'
    | 'dash'
    | 'hit'
    | 'knockback'
    | 'shield'
    | 'collect'
    | 'victory'
    | 'defeat'
    | 'boss_brace';
  facingAngle: number; // radians, 0 = right, PI/2 = down
  time: number;
  animProgress: number; // 0..1 for one-shot animations
  speedRatio: number; // 0..1
  shieldActive: boolean;
  flowActive: boolean;
  speedBoostActive: boolean;
  hitFlash: boolean;
  specialKind?: AbilityId;
  aimAngle?: number;
}

export const APPROVED_LOCATIONS: LocationId[] = [
  'library',
  'hostel',
  'classroom',
  'lab',
  'cafeteria',
  'quad',
  'grounds',
];

export const APPROVED_ENEMIES: EnemyType[] = [
  'ping_sprite',
  'heartbound',
  'fomo_runner',
  'scroll_slime',
  'group_chat_gremlin',
  'fomo_beast',
  'group_chat_hydra',
];

export const APPROVED_BOSSES: BossId[] = [
  'ping_swarm_captain',
  'cancelled_trip',
  'scroll_slime_king',
  'group_chat_hydra_boss',
  'notification_overlord',
];

export const APPROVED_ROUTES: RouteId[] = [
  'main_avenue',
  'library_lane',
  'hostel_road',
];

export const ENEMY_DISPLAY_NAMES: Record<EnemyType | BossId | 'hazard', string> = {
  ping_sprite: 'Ping Sprite',
  heartbound: 'LOVE (Heartbound)',
  fomo_runner: 'FOMO Runner',
  scroll_slime: 'Scroll Slime',
  group_chat_gremlin: 'Group Chat Gremlin',
  fomo_beast: 'FOMO Beast',
  group_chat_hydra: 'Group Chat Hydra',
  ping_swarm_captain: 'Ping Swarm Captain',
  cancelled_trip: 'The Cancelled Trip',
  scroll_slime_king: 'Scroll Slime King',
  group_chat_hydra_boss: 'Group Chat Hydra',
  notification_overlord: 'The Notification Overlord',
  hazard: 'Distraction Zone',
};

export const CHARACTER_META: Record<
  CharacterId,
  { name: string; title: string; style: string; accent: string; bio: string }
> = {
  boy: {
    name: 'Aarav',
    title: 'CS Sophomore',
    style: 'Quick-witted • Balanced',
    accent: '#E85D3F',
    bio: 'Always one tab away from submitting his lab. Brings a crisp Focus Stylus, teal hoodie, and unstoppable deadline energy.',
  },
  girl: {
    name: 'Diya',
    title: 'Design & AI Lead',
    style: 'Sharp-eyed • Balanced',
    accent: '#1F7A8C',
    bio: 'Master of escaping chaotic hostel plans. Armed with a golden-trimmed satchel, denim jacket, and pinpoint Focus Bolts.',
  },
};

export const ABILITY_META: Record<
  AbilityId,
  { name: string; keyBind: string; cooldownMs: number; description: string }
> = {
  focus_bolt: {
    name: 'Focus Bolt',
    keyBind: 'J / Click',
    cooldownMs: 260,
    description: 'Fires a sharp energy bolt toward your aim direction.',
  },
  quick_dash: {
    name: 'Quick Dash',
    keyBind: 'Shift',
    cooldownMs: 1400,
    description: 'Burst dodge with brief invulnerability and motion trail.',
  },
  focus_pulse: {
    name: 'Focus Pulse',
    keyBind: 'Space',
    cooldownMs: 4200,
    description: 'Radial shockwave that knocks nearby distractions away.',
  },
  mute_shield: {
    name: 'Mute Shield',
    keyBind: 'Q',
    cooldownMs: 7500,
    description: 'Silences incoming pings with a protective energy barrier.',
  },
  time_bubble: {
    name: 'Time Bubble',
    keyBind: 'Q',
    cooldownMs: 9000,
    description: 'Drops a calm field that slows all enemies inside.',
  },
  flow_state: {
    name: 'Flow State',
    keyBind: 'Q',
    cooldownMs: 12000,
    description: 'Overcharges attack rate, move speed, and cooldown regen.',
  },
};

export const UPGRADE_OPTIONS: Array<{
  id: UpgradeId;
  name: string;
  tagline: string;
  effect: string;
  accent: string;
}> = [
  {
    id: 'reflection_shield',
    name: 'Reflection Shield',
    tagline: 'Send the spam right back',
    effect: 'Shield blocks stronger hits and reflects incoming enemy projectiles back at attackers.',
    accent: '#1F7A8C',
  },
  {
    id: 'chain_pulse',
    name: 'Chain Pulse',
    tagline: 'Arc through crowded groups',
    effect: 'Focus Bolts spark to 1 nearby enemy for bonus damage, shredding Ping swarms and gremlins.',
    accent: '#F0A202',
  },
  {
    id: 'deep_focus',
    name: 'Deep Focus',
    tagline: 'Relentless momentum',
    effect: '+25% Focus Bolt damage, 20% faster ability cooldowns, and +25 max health.',
    accent: '#E85D3F',
  },
];
