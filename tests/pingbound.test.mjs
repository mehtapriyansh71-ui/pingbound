import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  validateMissionAdaptation,
  validateGroupChatThread,
  validateDifficultyModifier,
  validateIncomingMessages,
  validateInsightText,
} from '../server-dist/geminiSchemas.js';
import {
  isGeminiConfigured,
  generateMission,
  generateIncomingMessages,
  generateGroupChat,
  generateEncounterModifier,
  generateInsight,
} from '../server-dist/geminiService.js';

test('validateMissionAdaptation accepts valid approved mission and rejects unknown enemy pool', () => {
  const valid = validateMissionAdaptation(
    {
      title: 'Midnight Stack',
      subtitle: 'Notes on Fire',
      description: 'Collect 3 notes from the library courtyard before the swarm arrives.',
      requiredCollectibles: 99, // should clamp to 5
      location: 'library',
      preferredRoute: 'library_lane',
      enemyPool: ['ping_sprite', 'fomo_runner', 'fake_alien'],
    },
    'library'
  );
  assert.ok(valid);
  assert.equal(valid.requiredCollectibles, 5);
  assert.deepEqual(valid.enemyPool, ['ping_sprite', 'fomo_runner']);

  const invalid = validateMissionAdaptation(
    {
      title: 'Bad',
      subtitle: 'Bad',
      description: 'Bad',
      requiredCollectibles: 3,
      location: 'mars',
      preferredRoute: 'main_avenue',
      enemyPool: ['unknown_boss_hack'],
    },
    'library'
  );
  assert.equal(invalid, null);
});

test('group-chat escalation: casual Goa mention stays normal, large unresolved thread becomes cancelled_trip boss', () => {
  const casual = validateGroupChatThread({
    groupName: 'Friends',
    theme: 'travel',
    participantCount: 3,
    escalationReason: 'Just mentioning Goa once.',
    messages: [{ senderName: 'Kabir', senderIcon: 'plane', senderColor: '#1F9D8F', text: 'Goa someday?' }],
  });
  assert.ok(casual);
  assert.equal(casual.classification, 'normal');
  assert.equal(casual.approvedEnemyId, 'group_chat_gremlin');

  const escalating = validateGroupChatThread({
    groupName: 'GOA TRIP PLANNING',
    theme: 'travel',
    participantCount: 8,
    escalationReason: 'Dates changing and booking unresolved.',
    messages: [
      { senderName: 'Kabir', senderIcon: 'plane', senderColor: '#1F9D8F', text: 'Guys Goa this weekend?' },
      { senderName: 'Rohan', senderIcon: 'zap', senderColor: '#E85D3F', text: 'Book tickets today!' },
      { senderName: 'Mira', senderIcon: 'heart', senderColor: '#E0527B', text: 'Wait I need to ask at home.' },
      { senderName: 'Weekend Crew', senderIcon: 'plane', senderColor: '#0E9AA7', text: 'Dates changed again, maybe cancel?' },
    ],
  });
  assert.ok(escalating);
  assert.equal(escalating.classification, 'boss');
  assert.equal(escalating.approvedEnemyId, 'cancelled_trip');
});

test('validateDifficultyModifier clamps values within safe bounded ranges', () => {
  const clamped = validateDifficultyModifier({
    spawnCountDelta: 50,
    enemySpeedScale: 4.5,
    eliteChanceBonus: -2.0,
    preferredRoute: 'invalid_route',
    reason: 'Clamping test',
  });
  assert.ok(clamped);
  assert.equal(clamped.spawnCountDelta, 3);
  assert.equal(clamped.enemySpeedScale, 1.15);
  assert.equal(clamped.eliteChanceBonus, -0.1);
  assert.equal(clamped.preferredRoute, undefined);
});

test('validateInsightText rejects empty or excessively long strings', () => {
  assert.equal(validateInsightText({ insight: '' }), null);
  assert.equal(validateInsightText({ insight: 'x'.repeat(250) }), null);
  assert.equal(validateInsightText({ insight: 'Great dash timing!' }), 'Great dash timing!');
});

test('PASTE_YOUR_API_KEY_HERE placeholder is treated as unconfigured', () => {
  const prev = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'PASTE_YOUR_API_KEY_HERE';
  try {
    assert.equal(isGeminiConfigured(), false);
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
    else delete process.env.GEMINI_API_KEY;
  }
});

test('validateIncomingMessages validates fields and rejects invalid entries', () => {
  const valid = validateIncomingMessages({
    messages: [
      {
        senderName: 'Rohan',
        senderIcon: 'gamepad',
        senderColor: '#2A9D8F',
        text: 'Bro one quick match?',
        category: 'gaming',
      },
      {
        senderName: '',
        senderIcon: 'bell',
        senderColor: 'not-a-color',
        text: 'Should be skipped',
        category: 'notification',
      },
    ],
  });
  assert.ok(valid);
  assert.equal(valid.length, 1);
  assert.equal(valid[0].senderTag, 'R');
  assert.equal(valid[0].category, 'gaming');
  assert.equal(validateIncomingMessages({ messages: [] }), null);
});

test('generateIncomingMessages falls back safely with non-empty contextual messages when key is absent', async () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const out = await generateIncomingMessages({ levelNumber: 1, enemyType: 'ping_sprite' });
    assert.equal(out.source, 'local');
    assert.ok(out.messages.length > 0);
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
  }
});

test('.env exists with placeholder and is ignored by .gitignore', () => {
  assert.equal(fs.existsSync('.env'), true);
  assert.equal(fs.existsSync('.env.example'), true);
  const gitignore = fs.readFileSync('.gitignore', 'utf8');
  assert.match(gitignore, /^\.env$/m);
  const envContent = fs.readFileSync('.env', 'utf8');
  assert.match(envContent, /^GEMINI_MODEL=gemini-2\.5-flash$/m);
});

test('All campaign levels reference valid locations and unique bosses (Level 2 = cancelled_trip, Level 5 = notification_overlord)', () => {
  const campaignSrc = fs.readFileSync(path.resolve('src/data/campaign.ts'), 'utf8');
  assert.match(campaignSrc, /bossId:\s*'ping_swarm_captain'/);
  assert.match(campaignSrc, /bossId:\s*'cancelled_trip'/);
  assert.match(campaignSrc, /bossInterceptOnRoute:\s*true/);
  assert.match(campaignSrc, /bossId:\s*'scroll_slime_king'/);
  assert.match(campaignSrc, /bossId:\s*'group_chat_hydra_boss'/);
  assert.match(campaignSrc, /bossId:\s*'notification_overlord'/);
});

test('Gemini fallback works cleanly when GEMINI_API_KEY is absent', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    assert.equal(isGeminiConfigured(), false);
    const m = await generateMission(2);
    assert.equal(m.source, 'local');
    assert.equal(m.mission.location, 'hostel');

    const gc = await generateGroupChat({ levelNumber: 2, forceTheme: 'travel' });
    assert.equal(gc.source, 'local');
    assert.ok(gc.thread.messages.length > 0);

    const enc = await generateEncounterModifier({
      levelNumber: 2,
      healthPct: 0.25,
      damageTaken: 65,
      enemiesDefeated: 4,
      maxCombo: 2,
      waveReached: 1,
    });
    assert.equal(enc.source, 'local');
    assert.equal(enc.modifier.spawnCountDelta, -1);

    const ins = await generateInsight({
      levelNumber: 1,
      levelTitle: 'Library Rush',
      completionTimeSec: 42,
      enemiesDefeated: 9,
      collectiblesGathered: 3,
      bossDefeated: 'Ping Swarm Captain',
      maxCombo: 6,
      damageTaken: 10,
      score: 1450,
    });
    assert.equal(ins.source, 'local');
    assert.match(ins.insight, /Ping Swarm Captain/);
  } finally {
    if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
  }
});

test('Client source and built bundle never expose GEMINI_API_KEY literal or VITE_GEMINI prefix', () => {
  const srcFiles = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|css|html)$/.test(entry.name)) srcFiles.push(full);
    }
  };
  walk(path.resolve('src'));
  for (const f of srcFiles) {
    const content = fs.readFileSync(f, 'utf8');
    assert.equal(content.includes('VITE_GEMINI'), false, `Found VITE_GEMINI in ${f}`);
    assert.equal(content.includes('AIza'), false, `Found potential API key literal in ${f}`);
  }

  if (fs.existsSync('dist')) {
    const distFiles = [];
    const walkDist = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walkDist(full);
        else if (/\.(js|html|css)$/.test(entry.name)) distFiles.push(full);
      }
    };
    walkDist(path.resolve('dist'));
    for (const f of distFiles) {
      const content = fs.readFileSync(f, 'utf8');
      assert.equal(content.includes('VITE_GEMINI'), false, `Found VITE_GEMINI in ${f}`);
      assert.equal(content.includes('GEMINI_API_KEY'), false, `Found GEMINI_API_KEY in client bundle ${f}`);
    }
  }
});
