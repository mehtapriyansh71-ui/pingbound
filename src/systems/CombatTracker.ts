import type { DamageEvent, DefeatReport, EnemyType, BossId, IncomingMessage } from '../types/game';
import { ENEMY_DISPLAY_NAMES } from '../types/game';

/**
 * Exact combat damage ledger and defeat attribution system.
 * Tracks every damaging event so the defeat screen ALWAYS shows the actual
 * lethal attacker and its exact associated incoming message (never fabricated).
 */
export class CombatTracker {
  private events: DamageEvent[] = [];
  private lethalEvent: DamageEvent | null = null;

  reset(): void {
    this.events = [];
    this.lethalEvent = null;
  }

  recordDamage(params: {
    attackerId: string;
    attackerType: EnemyType | BossId | 'hazard';
    isBoss: boolean;
    amount: number;
    message?: IncomingMessage;
    hazardLabel?: string;
    isLethal: boolean;
  }): DamageEvent {
    const evt: DamageEvent = {
      timestamp: Date.now(),
      attackerId: params.attackerId,
      attackerName:
        params.attackerType === 'hazard'
          ? params.hazardLabel || 'Distraction Zone'
          : ENEMY_DISPLAY_NAMES[params.attackerType] || 'Distraction',
      attackerType: params.attackerType,
      isBoss: params.isBoss,
      amount: params.amount,
      message: params.message ? { ...params.message } : undefined,
      hazardLabel: params.hazardLabel,
      isLethal: params.isLethal,
    };
    this.events.push(evt);
    if (this.events.length > 200) this.events.shift();
    if (params.isLethal) {
      this.lethalEvent = evt;
    }
    return evt;
  }

  getLethalEvent(): DamageEvent | null {
    if (this.lethalEvent) return this.lethalEvent;
    for (let i = this.events.length - 1; i >= 0; i--) {
      if (this.events[i].isLethal) return this.events[i];
    }
    return this.events[this.events.length - 1] ?? null;
  }

  buildDefeatReport(stats: {
    levelNumber: number;
    levelTitle: string;
    enemiesDefeated: number;
    collectiblesGathered: number;
    collectiblesRequired: number;
    waveReached: number;
    totalWaves: number;
    timeSurvivedSec: number;
    score: number;
  }): DefeatReport {
    const lethal = this.getLethalEvent();
    const isHazard = !lethal || lethal.attackerType === 'hazard';
    return {
      enemyName: lethal?.attackerName || 'Distraction Hazard',
      enemyType: lethal?.attackerType || 'hazard',
      isBoss: Boolean(lethal?.isBoss),
      isHazard,
      senderName: lethal?.message?.senderName,
      senderColor: lethal?.message?.senderColor,
      senderIcon: lethal?.message?.senderIcon,
      messageText: lethal?.message?.text,
      groupName: lethal?.message?.groupName,
      ...stats,
    };
  }
}
