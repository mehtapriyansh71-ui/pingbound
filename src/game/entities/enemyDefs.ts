import type { BossId, EnemyType } from '../../types/game';

export interface EnemyStats {
  hp: number;
  speed: number;
  contactDamage: number;
  radius: number;
  score: number;
  isElite?: boolean;
}

export const ENEMY_STATS: Record<EnemyType, EnemyStats> = {
  ping_sprite: { hp: 1, speed: 148, contactDamage: 8, radius: 18, score: 50 },
  heartbound: { hp: 2, speed: 122, contactDamage: 11, radius: 20, score: 85 },
  fomo_runner: { hp: 2, speed: 174, contactDamage: 11, radius: 20, score: 100 },
  scroll_slime: { hp: 2, speed: 86, contactDamage: 10, radius: 22, score: 95 },
  group_chat_gremlin: { hp: 2, speed: 112, contactDamage: 10, radius: 21, score: 110 },
  fomo_beast: { hp: 6, speed: 106, contactDamage: 16, radius: 28, score: 260, isElite: true },
  group_chat_hydra: { hp: 7, speed: 84, contactDamage: 14, radius: 30, score: 320, isElite: true },
};

export interface BossStats {
  hp: number;
  speed: number;
  radius: number;
  score: number;
  title: string;
  subtitle: string;
}

export const BOSS_STATS: Record<BossId, BossStats> = {
  ping_swarm_captain: {
    hp: 20,
    speed: 96,
    radius: 44,
    score: 800,
    title: 'Ping Swarm Captain',
    subtitle: 'Chief Notification Officer',
  },
  cancelled_trip: {
    hp: 34,
    speed: 102,
    radius: 52,
    score: 1400,
    title: 'THE CANCELLED TRIP',
    subtitle: 'Travel-Plan Overlord • Goa 2026',
  },
  scroll_slime_king: {
    hp: 38,
    speed: 78,
    radius: 50,
    score: 1500,
    title: 'Scroll Slime King',
    subtitle: 'Lord of Infinite Feeds',
  },
  group_chat_hydra_boss: {
    hp: 46,
    speed: 82,
    radius: 52,
    score: 1800,
    title: 'Group Chat Hydra',
    subtitle: 'Three Threads • Zero Commits',
  },
  notification_overlord: {
    hp: 68,
    speed: 98,
    radius: 56,
    score: 2800,
    title: 'THE NOTIFICATION OVERLORD',
    subtitle: 'Apex Sovereign of Distraction',
  },
};
