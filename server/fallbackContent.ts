import type {
  ApprovedIcon,
  ApprovedLocation,
  ApprovedTheme,
  ValidatedDifficultyModifier,
  ValidatedGroupChatThread,
  ValidatedIncomingMessage,
  ValidatedMissionAdaptation,
} from './geminiSchemas.js';

export const LOCAL_MISSIONS: Record<number, ValidatedMissionAdaptation> = {
  1: {
    title: 'Library Rush',
    subtitle: 'Quiet Hours Broken',
    description:
      'Gather 3 research papers from the University Library courtyard and drop them at the Main Quad desk before the Ping Swarm overwhelms the avenue.',
    requiredCollectibles: 3,
    location: 'library',
    preferredRoute: 'main_avenue',
    enemyPool: ['ping_sprite', 'group_chat_gremlin', 'fomo_runner'],
  },
  2: {
    title: 'Hostel Escape',
    subtitle: 'The Road to Goa (Never)',
    description:
      'Recover 3 project files around the Student Hostel and carry them toward the Library. Watch out for The Cancelled Trip intercepting the central road.',
    requiredCollectibles: 3,
    location: 'hostel',
    preferredRoute: 'hostel_road',
    enemyPool: ['fomo_runner', 'heartbound', 'ping_sprite', 'group_chat_gremlin', 'fomo_beast'],
  },
  3: {
    title: 'Classroom Crisis',
    subtitle: 'One Reel Turns Into Forty',
    description:
      'Collect 4 lecture notes across the Classroom Block before midnight review. Dodge slowing Scroll Slime zones!',
    requiredCollectibles: 4,
    location: 'classroom',
    preferredRoute: 'library_lane',
    enemyPool: ['scroll_slime', 'group_chat_gremlin', 'heartbound', 'fomo_runner'],
  },
  4: {
    title: 'Project Lab',
    subtitle: 'Who Is Doing the Backend?',
    description:
      'Retrieve 4 prototype circuit components around the CS & Project Lab and deliver them to the Cafeteria bench.',
    requiredCollectibles: 4,
    location: 'lab',
    preferredRoute: 'main_avenue',
    enemyPool: ['group_chat_hydra', 'fomo_runner', 'scroll_slime', 'group_chat_gremlin', 'heartbound'],
  },
  5: {
    title: 'Final Submission',
    subtitle: '11:59 PM Showdown',
    description:
      'Gather all 4 submission packets across campus and defeat The Notification Overlord at the Main Quadrangle.',
    requiredCollectibles: 4,
    location: 'grounds',
    preferredRoute: 'main_avenue',
    enemyPool: ['ping_sprite', 'heartbound', 'fomo_runner', 'scroll_slime', 'group_chat_gremlin', 'fomo_beast', 'group_chat_hydra'],
  },
};

export const LOCAL_GROUP_CHATS: ValidatedGroupChatThread[] = [
  // ~60% travel/getaway mix
  {
    id: 'local-gc-goa',
    groupName: 'GOA TRIP PLANNING 🌴',
    theme: 'travel',
    participantCount: 9,
    classification: 'boss',
    approvedEnemyId: 'cancelled_trip',
    escalationReason: '9 members debating unresolved tickets, dates changed repeatedly.',
    messages: [
      { senderName: 'Kabir', senderIcon: 'plane', senderColor: '#1F9D8F', text: 'Guys, Goa this weekend?' },
      { senderName: 'Rohan', senderIcon: 'zap', senderColor: '#E85D3F', text: 'Done bro. Everyone is coming.' },
      { senderName: 'Mira', senderIcon: 'heart', senderColor: '#E0527B', text: "Let's book the tickets today!" },
      { senderName: 'Aarav', senderIcon: 'users', senderColor: '#5B6478', text: 'Wait, I need to ask at home.' },
      { senderName: 'Weekend Crew', senderIcon: 'plane', senderColor: '#0E9AA7', text: 'Guys, dates changed again.' },
    ],
  },
  {
    id: 'local-gc-hills',
    groupName: 'LONAVALA WEEKEND ⛰️',
    theme: 'travel',
    participantCount: 6,
    classification: 'elite',
    approvedEnemyId: 'group_chat_hydra',
    escalationReason: 'Unresolved villa booking and shifting dates.',
    messages: [
      { senderName: 'Dev', senderIcon: 'plane', senderColor: '#2A9D8F', text: 'Villa found! Who can confirm tonight?' },
      { senderName: 'Riya', senderIcon: 'users', senderColor: '#F0A202', text: "I'll confirm tomorrow maybe." },
      { senderName: 'Kabir', senderIcon: 'zap', senderColor: '#E85D3F', text: 'Bro dates just changed to Sunday.' },
    ],
  },
  {
    id: 'local-gc-bike',
    groupName: 'MORNING RIDE 🏍️',
    theme: 'travel',
    participantCount: 3,
    classification: 'normal',
    approvedEnemyId: 'group_chat_gremlin',
    escalationReason: 'Casual short trip suggestion.',
    messages: [
      { senderName: 'Tanya', senderIcon: 'plane', senderColor: '#3FA7B8', text: 'Quick sunrise ride to the dam tomorrow?' },
    ],
  },
  {
    id: 'local-gc-project',
    groupName: 'PROJECT SQUAD 💻',
    theme: 'project',
    participantCount: 5,
    classification: 'elite',
    approvedEnemyId: 'group_chat_hydra',
    escalationReason: 'Deadline panic and unowned backend task.',
    messages: [
      { senderName: 'Rohan', senderIcon: 'laptop', senderColor: '#3B5BA9', text: 'Guys, deadline is tomorrow!' },
      { senderName: 'Tanya', senderIcon: 'book', senderColor: '#F0A202', text: 'Who is doing the backend?' },
      { senderName: 'Kabir', senderIcon: 'zap', senderColor: '#E85D3F', text: 'Wait did anyone submit it?' },
    ],
  },
  {
    id: 'local-gc-pizza',
    groupName: 'HOSTEL FOODIES 🍕',
    theme: 'food',
    participantCount: 4,
    classification: 'normal',
    approvedEnemyId: 'fomo_runner',
    escalationReason: 'Casual food invitation.',
    messages: [
      { senderName: 'Kabir', senderIcon: 'pizza', senderColor: '#E87E24', text: 'Anyone coming for pizza near Gate 2?' },
    ],
  },
];

export function pickLocalGroupChat(forceTheme?: ApprovedTheme): ValidatedGroupChatThread {
  const pool = forceTheme ? LOCAL_GROUP_CHATS.filter((c) => c.theme === forceTheme) : LOCAL_GROUP_CHATS;
  return pool[Math.floor(Math.random() * pool.length)] || LOCAL_GROUP_CHATS[0];
}

export function getLocalMission(levelNumber: number): { mission: ValidatedMissionAdaptation; location: ApprovedLocation } {
  const idx = Math.max(1, Math.min(5, Math.floor(levelNumber)));
  const m = LOCAL_MISSIONS[idx];
  return { mission: m, location: m.location };
}

export function computeLocalDifficultyServer(input: {
  healthPct: number;
  damageTaken: number;
  maxCombo: number;
}): ValidatedDifficultyModifier {
  if (input.healthPct >= 0.8 && input.damageTaken <= 15 && input.maxCombo >= 5) {
    return {
      spawnCountDelta: 1,
      enemySpeedScale: 1.06,
      eliteChanceBonus: 0.08,
      preferredRoute: 'main_avenue',
      reason: 'High momentum — slightly raising wave tempo.',
    };
  }
  if (input.healthPct <= 0.35 || input.damageTaken >= 55) {
    return {
      spawnCountDelta: -1,
      enemySpeedScale: 0.92,
      eliteChanceBonus: -0.05,
      preferredRoute: 'hostel_road',
      reason: 'Heavy damage taken — slightly easing the next wave.',
    };
  }
  return {
    spawnCountDelta: 0,
    enemySpeedScale: 1,
    eliteChanceBonus: 0,
    reason: 'Steady campus combat pacing.',
  };
}

const LOCAL_MESSAGES_BY_ENEMY: Record<string, ValidatedIncomingMessage[]> = {
  ping_sprite: [
    { senderName: 'Campus Buzz', senderTag: 'CB', senderColor: '#E85D3F', senderIcon: 'bell', text: '12 unread reactions on a reel from yesterday!', category: 'notification' },
    { senderName: 'QuickPing', senderTag: 'QP', senderColor: '#F0A202', senderIcon: 'zap', text: 'Streak expiring soon! Open app for 5 seconds.', category: 'notification' },
  ],
  heartbound: [
    { senderName: 'Mira', senderTag: 'MR', senderColor: '#E0527B', senderIcon: 'heart', text: 'I miss you! Come online, I want to talk ❤️', category: 'relationship' },
  ],
  fomo_runner: [
    { senderName: 'Rohan', senderTag: 'RH', senderColor: '#2A9D8F', senderIcon: 'gamepad', text: 'Bro, one quick match before dinner?', category: 'gaming' },
    { senderName: 'Kabir', senderTag: 'KB', senderColor: '#E87E24', senderIcon: 'pizza', text: 'Everyone is going for pizza near Gate 2!', category: 'food' },
  ],
  scroll_slime: [
    { senderName: 'Reel Alert', senderTag: 'RL', senderColor: '#7C5CE0', senderIcon: 'phone', text: 'Someone sent you a reel. Only 18 seconds allegedly.', category: 'scroll' },
  ],
  group_chat_gremlin: [
    { senderName: 'Weekend Crew', senderTag: 'WC', senderColor: '#1F9D8F', senderIcon: 'plane', text: 'Guys, Lonavala or Pondy next Friday?', category: 'travel', groupName: 'WEEKEND TRIP 🌴' },
    { senderName: 'Project Group', senderTag: 'PG', senderColor: '#3B6FB6', senderIcon: 'book', text: 'Who has the latest slide deck file?', category: 'project', groupName: 'PROJECT GROUP 📚' },
  ],
  fomo_beast: [
    { senderName: 'Night Crew', senderTag: 'NC', senderColor: '#D64550', senderIcon: 'party', text: 'Everyone is downstairs at the chai stall right now!', category: 'weekend', groupName: 'HOSTEL LOBBY' },
  ],
  group_chat_hydra: [
    { senderName: 'Project Squad', senderTag: 'PS', senderColor: '#3B5BA9', senderIcon: 'laptop', text: 'Deadline is tomorrow — who is doing the backend?!', category: 'project', groupName: 'PROJECT SQUAD 💻' },
  ],
};

export function getLocalIncomingMessages(enemyType: string): ValidatedIncomingMessage[] {
  const pool = LOCAL_MESSAGES_BY_ENEMY[enemyType] || LOCAL_MESSAGES_BY_ENEMY.ping_sprite;
  return pool.map((m) => ({ ...m, senderIcon: m.senderIcon as ApprovedIcon }));
}
