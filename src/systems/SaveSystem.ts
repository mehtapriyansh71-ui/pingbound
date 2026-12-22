import type { AbilityId, AudioSettings, CharacterId, EnvironmentPref, SaveData, UiTheme, UpgradeId } from '../types/game';

const STORAGE_KEY = 'pingbound_save_v1';

export const DEFAULT_AUDIO: AudioSettings = {
  masterVolume: 0.75,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  muted: false,
};

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    selectedCharacter: 'boy',
    uiTheme: 'light',
    environmentPref: 'auto',
    highestUnlockedLevel: 1,
    completedLevels: [],
    unlockedAbilities: ['focus_bolt', 'quick_dash'],
    selectedUpgrade: null,
    bestScores: {},
    totalFocusSparks: 0,
    audio: { ...DEFAULT_AUDIO },
    reducedMotion:
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    hasStartedCampaign: false,
  };
}

function clamp01(n: unknown, fallback: number): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

export function loadSave(): SaveData {
  const fallback = createDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const validAbilities: AbilityId[] = [
      'focus_bolt',
      'quick_dash',
      'focus_pulse',
      'mute_shield',
      'time_bubble',
      'flow_state',
    ];
    const validUpgrades: UpgradeId[] = ['reflection_shield', 'chain_pulse', 'deep_focus'];
    const unlocked = Array.isArray(parsed.unlockedAbilities)
      ? parsed.unlockedAbilities.filter((a): a is AbilityId => validAbilities.includes(a))
      : fallback.unlockedAbilities;
    if (!unlocked.includes('focus_bolt')) unlocked.unshift('focus_bolt');
    if (!unlocked.includes('quick_dash')) unlocked.push('quick_dash');

    const completed = Array.isArray(parsed.completedLevels)
      ? parsed.completedLevels.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 5)
      : [];

    return {
      version: 1,
      selectedCharacter: parsed.selectedCharacter === 'girl' ? 'girl' : 'boy',
      uiTheme: parsed.uiTheme === 'dark' ? 'dark' : 'light',
      environmentPref:
        parsed.environmentPref === 'day' || parsed.environmentPref === 'night'
          ? parsed.environmentPref
          : 'auto',
      highestUnlockedLevel: Math.max(
        1,
        Math.min(5, typeof parsed.highestUnlockedLevel === 'number' ? Math.floor(parsed.highestUnlockedLevel) : 1)
      ),
      completedLevels: Array.from(new Set(completed)).sort((a, b) => a - b),
      unlockedAbilities: Array.from(new Set(unlocked)),
      selectedUpgrade:
        parsed.selectedUpgrade && validUpgrades.includes(parsed.selectedUpgrade)
          ? parsed.selectedUpgrade
          : null,
      bestScores:
        parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      totalFocusSparks:
        typeof parsed.totalFocusSparks === 'number' && Number.isFinite(parsed.totalFocusSparks)
          ? Math.max(0, Math.floor(parsed.totalFocusSparks))
          : 0,
      audio: {
        masterVolume: clamp01(parsed.audio?.masterVolume, DEFAULT_AUDIO.masterVolume),
        musicVolume: clamp01(parsed.audio?.musicVolume, DEFAULT_AUDIO.musicVolume),
        sfxVolume: clamp01(parsed.audio?.sfxVolume, DEFAULT_AUDIO.sfxVolume),
        muted: Boolean(parsed.audio?.muted),
      },
      reducedMotion: typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : fallback.reducedMotion,
      hasStartedCampaign: Boolean(parsed.hasStartedCampaign),
    };
  } catch {
    return fallback;
  }
}

export function persistSave(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSave();
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return fresh;
}

export function updateSaveSettings(
  current: SaveData,
  patch: Partial<{
    selectedCharacter: CharacterId;
    uiTheme: UiTheme;
    environmentPref: EnvironmentPref;
    audio: AudioSettings;
    reducedMotion: boolean;
  }>
): SaveData {
  const next: SaveData = {
    ...current,
    ...patch,
    audio: patch.audio ? { ...patch.audio } : { ...current.audio },
  };
  persistSave(next);
  return next;
}
