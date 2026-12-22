import type { DifficultyModifier, PlayerPerformanceMetrics } from '../types/game';

/**
 * Bounded deterministic adaptive difficulty calculator.
 * Ensures difficulty never spikes unfairly or strips earned rewards.
 */
export function computeLocalDifficulty(metrics: PlayerPerformanceMetrics): DifficultyModifier {
  let spawnCountDelta = 0;
  let enemySpeedScale = 1;
  let eliteChanceBonus = 0;
  let reason = 'Balanced pacing for the current campus route.';

  if (metrics.healthPct >= 0.8 && metrics.damageTaken <= 15 && metrics.maxCombo >= 5) {
    spawnCountDelta = 1;
    enemySpeedScale = 1.06;
    eliteChanceBonus = 0.08;
    reason = 'Strong momentum detected — slightly increasing wave pressure.';
  } else if (metrics.healthPct <= 0.35 || metrics.damageTaken >= 55) {
    spawnCountDelta = -1;
    enemySpeedScale = 0.92;
    eliteChanceBonus = -0.05;
    reason = 'Heavy damage taken — slightly easing the next wave for recovery.';
  }

  return {
    spawnCountDelta: Math.max(-2, Math.min(3, spawnCountDelta)),
    enemySpeedScale: Math.max(0.85, Math.min(1.15, enemySpeedScale)),
    eliteChanceBonus: Math.max(-0.1, Math.min(0.2, eliteChanceBonus)),
    reason,
    source: 'local',
  };
}

export function clampDifficultyModifier(mod: DifficultyModifier): DifficultyModifier {
  return {
    ...mod,
    spawnCountDelta: Math.max(-2, Math.min(3, Math.round(mod.spawnCountDelta))),
    enemySpeedScale: Math.max(0.85, Math.min(1.15, mod.enemySpeedScale)),
    eliteChanceBonus: Math.max(-0.1, Math.min(0.2, mod.eliteChanceBonus)),
  };
}
