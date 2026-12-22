import type { BossId, EnemyType, GroupChatThread, IncomingMessage } from '../types/game';

interface MessageTemplate {
  senderName: string;
  senderTag: string;
  senderColor: string;
  senderIcon: IncomingMessage['senderIcon'];
  text: string;
  category: IncomingMessage['category'];
  groupName?: string;
}

export const ENEMY_MESSAGE_POOLS: Record<EnemyType, MessageTemplate[]> = {
  ping_sprite: [
    {
      senderName: 'BuzzFeed Alerts',
      senderTag: 'BA',
      senderColor: '#E85D3F',
      senderIcon: 'bell',
      text: 'You have 14 unread reactions on a meme from Tuesday!',
      category: 'notification',
    },
    {
      senderName: 'Campus Buzz',
      senderTag: 'CB',
      senderColor: '#F0A202',
      senderIcon: 'bell',
      text: 'Someone tagged you in a photo. Tap to ruin your focus.',
      category: 'notification',
    },
    {
      senderName: 'QuickPing',
      senderTag: 'QP',
      senderColor: '#E85D3F',
      senderIcon: 'zap',
      text: 'Streak expiring in 3 hours! Send literally anything.',
      category: 'notification',
    },
    {
      senderName: 'Flash Sale',
      senderTag: 'FS',
      senderColor: '#D64550',
      senderIcon: 'bell',
      text: 'Headphones you browsed once are 4% off right now!',
      category: 'notification',
    },
    {
      senderName: 'App Update',
      senderTag: 'AU',
      senderColor: '#1F7A8C',
      senderIcon: 'phone',
      text: 'New badge unlocked: Checked phone 42 times today.',
      category: 'notification',
    },
  ],
  heartbound: [
    {
      senderName: 'Mira',
      senderTag: 'MR',
      senderColor: '#E0527B',
      senderIcon: 'heart',
      text: 'I miss you! Come online, I want to talk ❤️',
      category: 'relationship',
    },
    {
      senderName: 'Ananya',
      senderTag: 'AN',
      senderColor: '#D64572',
      senderIcon: 'heart',
      text: 'Guess what just happened outside the cafeteria? Call me!',
      category: 'relationship',
    },
    {
      senderName: 'Mira',
      senderTag: 'MR',
      senderColor: '#E0527B',
      senderIcon: 'heart',
      text: 'Still studying? Take a tiny 5-minute break for me?',
      category: 'relationship',
    },
    {
      senderName: 'Vikram',
      senderTag: 'VK',
      senderColor: '#CC4E7A',
      senderIcon: 'heart',
      text: 'Saved you the best playlist — listen right now!',
      category: 'relationship',
    },
  ],
  fomo_runner: [
    {
      senderName: 'Rohan',
      senderTag: 'RH',
      senderColor: '#2A9D8F',
      senderIcon: 'gamepad',
      text: 'Bro, one match? Literally just one quick ranked game.',
      category: 'gaming',
    },
    {
      senderName: 'Kabir',
      senderTag: 'KB',
      senderColor: '#F08C2E',
      senderIcon: 'pizza',
      text: 'Everyone is going for pizza near Gate 2! Come fast!',
      category: 'food',
    },
    {
      senderName: 'Tanya',
      senderTag: 'TN',
      senderColor: '#3FA7B8',
      senderIcon: 'plane',
      text: 'Quick drive to the lake at sunset? Leaving in 10!',
      category: 'travel',
    },
    {
      senderName: 'Dev',
      senderTag: 'DV',
      senderColor: '#E85D3F',
      senderIcon: 'party',
      text: 'Roof jam session started — don’t be the only one missing!',
      category: 'festival',
    },
  ],
  scroll_slime: [
    {
      senderName: 'Reel Alert',
      senderTag: 'RL',
      senderColor: '#7C5CE0',
      senderIcon: 'phone',
      text: 'Someone sent you a reel. It’s only 18 seconds (allegedly).',
      category: 'scroll',
    },
    {
      senderName: 'Trending Clip',
      senderTag: 'TC',
      senderColor: '#6D4FD1',
      senderIcon: 'phone',
      text: 'Watch this cat explain calculus better than your lecture.',
      category: 'scroll',
    },
    {
      senderName: 'ShortFeed',
      senderTag: 'SF',
      senderColor: '#8B63E6',
      senderIcon: 'zap',
      text: 'Wait till the end! Part 4 of 19 is already waiting.',
      category: 'scroll',
    },
  ],
  group_chat_gremlin: [
    // Mix targets ~60% travel/getaway/trip themes and ~40% project/food/class
    {
      senderName: 'Weekend Crew',
      senderTag: 'WC',
      senderColor: '#1F9D8F',
      senderIcon: 'plane',
      text: 'Wait should we do Lonavala or Pondy next Friday?',
      category: 'travel',
      groupName: 'WEEKEND TRIP 🌴',
    },
    {
      senderName: 'Roadtrip Gang',
      senderTag: 'RT',
      senderColor: '#2A9D8F',
      senderIcon: 'plane',
      text: 'Sent a reel of a homestay. Everyone react with 🔥 if in!',
      category: 'travel',
      groupName: 'HILLS MAYBE ⛰️',
    },
    {
      senderName: 'Goa Squad',
      senderTag: 'GS',
      senderColor: '#0E9AA7',
      senderIcon: 'plane',
      text: 'Guys check train prices before they double tonight!',
      category: 'travel',
      groupName: 'GOA TRIP PLANNING 🌴',
    },
    {
      senderName: 'Project Group',
      senderTag: 'PG',
      senderColor: '#3B6FB6',
      senderIcon: 'book',
      text: 'Guys, who has the final slide deck file?',
      category: 'project',
      groupName: 'PROJECT GROUP 📚',
    },
    {
      senderName: 'Weekend Crew',
      senderTag: 'WC',
      senderColor: '#E87E24',
      senderIcon: 'pizza',
      text: 'Anyone coming for cheese burst pizza at 8?',
      category: 'food',
      groupName: 'HOSTEL FOODIES 🍕',
    },
    {
      senderName: 'Class Group',
      senderTag: 'CG',
      senderColor: '#5B6478',
      senderIcon: 'users',
      text: 'Was there an assignment due today or next week?',
      category: 'academic',
      groupName: 'CLASS SECTION B 🎓',
    },
  ],
  fomo_beast: [
    {
      senderName: 'Squad Leader',
      senderTag: 'SL',
      senderColor: '#E07A22',
      senderIcon: 'plane',
      text: 'BRO WE ALREADY CHECKED BAGS! Tell us in 2 mins or we leave!',
      category: 'travel',
      groupName: 'SPONTANEOUS TRIP 🚐',
    },
    {
      senderName: 'Night Crew',
      senderTag: 'NC',
      senderColor: '#D64550',
      senderIcon: 'party',
      text: 'Everyone is downstairs at the chai stall. Your loss!',
      category: 'weekend',
      groupName: 'HOSTEL LOBBY 🔥',
    },
  ],
  group_chat_hydra: [
    {
      senderName: 'Project Squad',
      senderTag: 'PS',
      senderColor: '#3B5BA9',
      senderIcon: 'laptop',
      text: 'Guys, deadline is tomorrow! Who is doing the backend?!',
      category: 'project',
      groupName: 'PROJECT SQUAD 💻',
    },
    {
      senderName: 'Trip Committee',
      senderTag: 'TC',
      senderColor: '#1F9D8F',
      senderIcon: 'plane',
      text: 'New poll: Bus, train, or cancel and pretend we never asked?',
      category: 'travel',
      groupName: 'GOA 2026 (FOR REAL) 🌴',
    },
  ],
};

export const BOSS_INTRO_THREADS: Record<BossId, GroupChatThread> = {
  ping_swarm_captain: {
    id: 'boss-ping-swarm',
    groupName: 'NOTIFICATION FLOOD 🔔',
    theme: 'casual',
    participantCount: 18,
    classification: 'boss',
    approvedEnemyId: 'ping_swarm_captain',
    escalationReason: 'Unstoppable barrage of simultaneous campus alerts.',
    source: 'local',
    messages: [
      { senderName: 'Campus Alerts', senderIcon: 'bell', senderColor: '#E85D3F', text: '32 unread notifications in 60 seconds!' },
      { senderName: 'BuzzFeed', senderIcon: 'zap', senderColor: '#F0A202', text: 'Check your phone just once. We promise.' },
      { senderName: 'QuickPing', senderIcon: 'bell', senderColor: '#D64550', text: 'Quiet hours? Never heard of them!' },
    ],
  },
  cancelled_trip: {
    id: 'boss-cancelled-trip',
    groupName: 'GOA TRIP PLANNING 🌴',
    theme: 'travel',
    participantCount: 9,
    classification: 'boss',
    approvedEnemyId: 'cancelled_trip',
    escalationReason:
      'High-activity travel thread with 9 participants, changing dates, unresolved ticket booking, and repeated cancellation threats.',
    source: 'local',
    messages: [
      { senderName: 'Kabir', senderIcon: 'plane', senderColor: '#1F9D8F', text: 'Guys, Goa this weekend?' },
      { senderName: 'Rohan', senderIcon: 'zap', senderColor: '#E85D3F', text: 'Done bro. Everyone is coming.' },
      { senderName: 'Mira', senderIcon: 'heart', senderColor: '#E0527B', text: "Let's book the tickets today!" },
      { senderName: 'Aarav', senderIcon: 'users', senderColor: '#5B6478', text: 'Wait, I need to ask at home.' },
      { senderName: 'Kabir', senderIcon: 'plane', senderColor: '#1F9D8F', text: "Okay, we'll confirm tomorrow." },
      { senderName: 'Weekend Crew', senderIcon: 'plane', senderColor: '#0E9AA7', text: 'Guys, dates changed again.' },
    ],
  },
  scroll_slime_king: {
    id: 'boss-scroll-king',
    groupName: 'MIDNIGHT REELS LOOP 📱',
    theme: 'casual',
    participantCount: 14,
    classification: 'boss',
    approvedEnemyId: 'scroll_slime_king',
    escalationReason: 'Endless short-form video loop dominating the classroom block.',
    source: 'local',
    messages: [
      { senderName: 'Reel Alert', senderIcon: 'phone', senderColor: '#7C5CE0', text: 'Just one more scroll before notes...' },
      { senderName: 'ShortFeed', senderIcon: 'zap', senderColor: '#6D4FD1', text: 'Congratulations! You lost 45 minutes.' },
      { senderName: 'Trending', senderIcon: 'phone', senderColor: '#8B63E6', text: 'Auto-play is now undefeated.' },
    ],
  },
  group_chat_hydra_boss: {
    id: 'boss-hydra',
    groupName: 'PROJECT SQUAD 💻',
    theme: 'project',
    participantCount: 7,
    classification: 'boss',
    approvedEnemyId: 'group_chat_hydra_boss',
    escalationReason: 'Multiple simultaneous unresolved project threads before submission.',
    source: 'local',
    messages: [
      { senderName: 'Project Squad', senderIcon: 'laptop', senderColor: '#3B5BA9', text: 'Guys, deadline is tomorrow!' },
      { senderName: 'Rohan', senderIcon: 'laptop', senderColor: '#2A9D8F', text: 'Who is doing the backend?' },
      { senderName: 'Tanya', senderIcon: 'book', senderColor: '#F0A202', text: 'Wait, did anyone submit it?' },
      { senderName: 'Kabir', senderIcon: 'zap', senderColor: '#E85D3F', text: 'My zip file just corrupted lol' },
    ],
  },
  notification_overlord: {
    id: 'boss-overlord',
    groupName: 'EVERYTHING EVERYWHERE 🚨',
    theme: 'festival',
    participantCount: 64,
    classification: 'boss',
    approvedEnemyId: 'notification_overlord',
    escalationReason: 'All campus pings, trip threads, reels, and deadlines merged into one boss.',
    source: 'local',
    messages: [
      { senderName: 'ALL GROUPS', senderIcon: 'bell', senderColor: '#D64550', text: '99+ unread messages across 12 chats!' },
      { senderName: 'Weekend Crew', senderIcon: 'plane', senderColor: '#1F9D8F', text: 'Goa dates changed ONE MORE TIME.' },
      { senderName: 'Project Squad', senderIcon: 'laptop', senderColor: '#3B5BA9', text: 'Is the final PDF due at 11:59 or 12?' },
      { senderName: 'Mira', senderIcon: 'heart', senderColor: '#E0527B', text: 'Call me when you survive this!' },
    ],
  },
};

export const LOCAL_GROUP_CHAT_THREADS: GroupChatThread[] = [
  // ~60% travel/trip threads
  {
    id: 'gc-travel-1',
    groupName: 'GOA TRIP PLANNING 🌴',
    theme: 'travel',
    participantCount: 8,
    classification: 'boss',
    approvedEnemyId: 'cancelled_trip',
    escalationReason: 'Repeated date changes, unresolved tickets, and 8 active members.',
    source: 'local',
    messages: [
      { senderName: 'Kabir', senderIcon: 'plane', senderColor: '#1F9D8F', text: 'Guys, Goa this weekend?' },
      { senderName: 'Rohan', senderIcon: 'zap', senderColor: '#E85D3F', text: 'Done bro. Pack bags tonight.' },
      { senderName: 'Neha', senderIcon: 'plane', senderColor: '#0E9AA7', text: 'Wait my lab got shifted to Saturday!' },
      { senderName: 'Weekend Crew', senderIcon: 'plane', senderColor: '#1F9D8F', text: 'Okay next month for sure!!' },
    ],
  },
  {
    id: 'gc-travel-2',
    groupName: 'HILLS GETAWAY ⛰️',
    theme: 'travel',
    participantCount: 5,
    classification: 'elite',
    approvedEnemyId: 'group_chat_hydra',
    escalationReason: 'Growing weekend getaway plan debating routes and stays.',
    source: 'local',
    messages: [
      { senderName: 'Dev', senderIcon: 'plane', senderColor: '#2A9D8F', text: 'Manali or Rishikesh after midsems?' },
      { senderName: 'Tanya', senderIcon: 'users', senderColor: '#F0A202', text: 'Make a poll! Whoever loses still has to come.' },
    ],
  },
  {
    id: 'gc-travel-3',
    groupName: 'QUICK ROADTRIP 🚐',
    theme: 'travel',
    participantCount: 3,
    classification: 'normal',
    approvedEnemyId: 'group_chat_gremlin',
    escalationReason: 'Casual travel suggestion with low escalation.',
    source: 'local',
    messages: [
      { senderName: 'Arjun', senderIcon: 'plane', senderColor: '#3FA7B8', text: 'Anyone up for a bike ride Sunday morning?' },
    ],
  },
  // ~40% non-travel threads
  {
    id: 'gc-project-1',
    groupName: 'PROJECT GROUP 📚',
    theme: 'project',
    participantCount: 4,
    classification: 'normal',
    approvedEnemyId: 'group_chat_gremlin',
    escalationReason: 'Routine file request before class.',
    source: 'local',
    messages: [
      { senderName: 'Riya', senderIcon: 'book', senderColor: '#3B6FB6', text: 'Guys, who has the latest PDF?' },
    ],
  },
  {
    id: 'gc-food-1',
    groupName: 'HOSTEL FOODIES 🍕',
    theme: 'food',
    participantCount: 6,
    classification: 'normal',
    approvedEnemyId: 'fomo_runner',
    escalationReason: 'Spontaneous late-night snack invitation.',
    source: 'local',
    messages: [
      { senderName: 'Kabir', senderIcon: 'pizza', senderColor: '#E87E24', text: 'Maggie + cold coffee outside Block C?' },
    ],
  },
];

let msgCounter = 0;
const livePools: Partial<Record<EnemyType, MessageTemplate[]>> = {};

export function setLiveIncomingMessages(
  enemyType: EnemyType,
  messages: MessageTemplate[]
): void {
  if (messages.length > 0) {
    livePools[enemyType] = messages.slice(0, 8);
  }
}

export function clearLiveIncomingMessages(): void {
  for (const k of Object.keys(livePools) as EnemyType[]) {
    delete livePools[k];
  }
}

export function pickIncomingMessage(
  enemyType: EnemyType,
  enemyId: string,
  extra?: Partial<IncomingMessage>
): IncomingMessage {
  const live = livePools[enemyType];
  const pool =
    live && live.length > 0
      ? live
      : ENEMY_MESSAGE_POOLS[enemyType] || ENEMY_MESSAGE_POOLS.ping_sprite;
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  msgCounter += 1;
  return {
    id: `msg-${msgCounter}-${Date.now()}`,
    senderName: tpl.senderName,
    senderTag: tpl.senderTag,
    senderColor: tpl.senderColor,
    senderIcon: tpl.senderIcon,
    text: tpl.text,
    category: tpl.category,
    groupName: tpl.groupName,
    enemyId,
    enemyType,
    timestamp: Date.now(),
    ...extra,
  };
}

export function pickBossMessage(bossId: BossId, enemyId: string): IncomingMessage {
  const thread = BOSS_INTRO_THREADS[bossId];
  const pick = thread.messages[Math.floor(Math.random() * thread.messages.length)];
  msgCounter += 1;
  return {
    id: `boss-msg-${msgCounter}-${Date.now()}`,
    senderName: pick.senderName,
    senderTag: pick.senderName.slice(0, 2).toUpperCase(),
    senderColor: pick.senderColor,
    senderIcon: pick.senderIcon,
    text: pick.text,
    category: thread.theme === 'travel' ? 'travel' : thread.theme === 'project' ? 'project' : 'notification',
    groupName: thread.groupName,
    isBoss: true,
    enemyId,
    enemyType: bossId,
    timestamp: Date.now(),
  };
}
