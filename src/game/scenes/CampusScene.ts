import Phaser from 'phaser';
import {
  DELIVERY_SPOTS,
  FOUNTAIN_CENTER,
  LOCATION_CENTERS,
  LOCATION_COLLECTIBLE_SPOTS,
  PROPS,
  SPAWN_ZONES,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getLocationAt,
  getRouteAt,
  isPointBlocked,
} from '../../data/campusMapData';
import { BOSS_INTRO_THREADS, pickBossMessage, pickIncomingMessage } from '../../data/messages';
import { AudioManager } from '../../systems/AudioManager';
import { CombatTracker } from '../../systems/CombatTracker';
import { clampDifficultyModifier, computeLocalDifficulty } from '../../systems/DifficultyManager';
import {
  ABILITY_META,
  ENEMY_DISPLAY_NAMES,
  type AbilityId,
  type BossId,
  type CharacterId,
  type CharacterVisualState,
  type CollectibleKind,
  type DefeatReport,
  type DifficultyModifier,
  type EnemyType,
  type EnvironmentPref,
  type GroupChatThread,
  type HudSnapshot,
  type IncomingMessage,
  type LevelResult,
  type MinimapSnapshot,
  type MissionConfig,
  type TimeOfDay,
  type UpgradeId,
} from '../../types/game';
import { renderCampusBaseCanvas } from '../art/CampusRenderer';
import { drawCharacterFrame } from '../art/CharacterDraw';
import { drawBossFrame, drawEnemyFrame } from '../art/EnemyDraw';
import { BOSS_STATS, ENEMY_STATS } from '../entities/enemyDefs';

export interface SceneCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMinimapUpdate: (snapshot: MinimapSnapshot) => void;
  onNotification: (msg: IncomingMessage) => void;
  onBossIntro: (payload: { title: string; subtitle: string; thread: GroupChatThread }) => void;
  onDefeat: (report: DefeatReport) => void;
  onLevelComplete: (result: LevelResult) => void;
  onRequestEncounterAdjust: (metrics: {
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
  }) => Promise<DifficultyModifier>;
}

interface EnemyEntity {
  id: string;
  type: EnemyType;
  sprite: Phaser.GameObjects.Sprite;
  hpBarBg: Phaser.GameObjects.Rectangle;
  hpBarFill: Phaser.GameObjects.Rectangle;
  bubbleText: Phaser.GameObjects.Text;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  contactDamage: number;
  scoreValue: number;
  isElite: boolean;
  attackCooldown: number;
  chargeTimer: number;
  chargeDirX: number;
  chargeDirY: number;
  hitFlashTimer: number;
  knockVx: number;
  knockVy: number;
  slowTimer: number;
  animTime: number;
  frameIdx: number;
  message: IncomingMessage;
  bubbleTimer: number;
}

interface BossEntity {
  id: string;
  bossId: BossId;
  title: string;
  subtitle: string;
  image: Phaser.GameObjects.Image;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texKey: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  phase: number;
  attackTimer: number;
  attackCycle: number;
  telegraph: 'none' | 'slam' | 'barrage' | 'summon' | 'clone';
  telegraphTimer: number;
  hitFlashTimer: number;
  knockVx: number;
  knockVy: number;
  slowTimer: number;
  message: IncomingMessage;
  clones: Array<{
    image: Phaser.GameObjects.Image;
    x: number;
    y: number;
    life: number;
    angle: number;
  }>;
}

interface ProjectileEntity {
  gfx: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  fromPlayer: boolean;
  damage: number;
  life: number;
  color: number;
  attackerId: string;
  attackerType: EnemyType | BossId;
  isBoss: boolean;
  message?: IncomingMessage;
  reflected?: boolean;
}

interface HazardZone {
  gfx: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  radius: number;
  kind: 'slime_slow' | 'time_bubble' | 'boss_blast' | 'pending_drop' | 'lane_sweep';
  timer: number;
  maxTimer: number;
  triggered: boolean;
  damage: number;
  label: string;
  attackerId: string;
  attackerType: EnemyType | BossId | 'hazard';
  isBoss: boolean;
  message?: IncomingMessage;
  width?: number;
  height?: number;
}

interface CollectibleEntity {
  gfx: Phaser.GameObjects.Container;
  x: number;
  y: number;
  kind: CollectibleKind;
  isMission: boolean;
  bobOffset: number;
}

interface SpawnWarning {
  gfx: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  timer: number;
  enemyType: EnemyType;
  message?: IncomingMessage;
}

interface FloatingText {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface AmbientTree {
  crown: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  baseX: number;
  baseY: number;
  baseAngle: number;
  variant: number;
  phase: number;
}

interface AmbientFlag {
  gfx: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  color: number;
  phase: number;
}

interface AmbientNpc {
  gfx: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  dir: number;
  speed: number;
  shirt: number;
  phase: number;
}

interface CloudShadow {
  gfx: Phaser.GameObjects.Ellipse;
  speed: number;
}

const MAX_ACTIVE_ENEMIES = 18;
const PLAYER_TEX_KEY = 'player_live_tex';
const BOSS_TEX_KEY = 'boss_live_tex';
const PLAYER_RADIUS = 17;

export class CampusScene extends Phaser.Scene {
  private callbacks: SceneCallbacks;
  private mode: 'menu' | 'playing' = 'menu';
  private paused = false;
  private ended = false;
  private character: CharacterId = 'boy';
  private envPref: EnvironmentPref = 'auto';
  private timeOfDay: TimeOfDay = 'day';
  private reducedMotion = false;
  private upgrade: UpgradeId | null = null;
  private mission: MissionConfig | null = null;
  private activeSpecial: AbilityId | null = null;
  private unlockedAbilities: Set<AbilityId> = new Set(['focus_bolt', 'quick_dash']);
  private aiSource: 'gemini' | 'local' | 'pending' = 'local';
  private difficultyMod: DifficultyModifier = {
    spawnCountDelta: 0,
    enemySpeedScale: 1,
    eliteChanceBonus: 0,
    reason: 'Default',
    source: 'local',
  };

  // World layers
  private groundImage!: Phaser.GameObjects.Image;
  private dayTexKey = 'campus_day';
  private nightTexKey = 'campus_night';
  private ambientTrees: AmbientTree[] = [];
  private ambientFlags: AmbientFlag[] = [];
  private ambientNpcs: AmbientNpc[] = [];
  private clouds: CloudShadow[] = [];
  private fountainGfx!: Phaser.GameObjects.Graphics;
  private nightFirefliesGfx!: Phaser.GameObjects.Graphics;
  private deliveryMarkerGfx!: Phaser.GameObjects.Graphics;
  private deliveryLabel!: Phaser.GameObjects.Text;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private birdGfx!: Phaser.GameObjects.Graphics;
  private birdX = -100;
  private birdY = 260;

  // Player state
  private playerImage!: Phaser.GameObjects.Image;
  private playerCanvas!: HTMLCanvasElement;
  private playerCtx!: CanvasRenderingContext2D;
  private playerX = 410;
  private playerY = 480;
  private playerVx = 0;
  private playerVy = 0;
  private playerFacing = Math.PI * 0.5;
  private playerHealth = 100;
  private playerMaxHealth = 100;
  private playerShield = 0;
  private playerMaxShield = 50;
  private invulnTimer = 0;
  private hitFlashTimer = 0;
  private dashTimer = 0;
  private dashDirX = 1;
  private dashDirY = 0;
  private speedBoostTimer = 0;
  private flowStateTimer = 0;
  private shieldActiveTimer = 0;
  private idleTimer = 0;
  private oneShotAnim: CharacterVisualState['animState'] | null = null;
  private oneShotTimer = 0;
  private oneShotDuration = 0.25;
  private hitStopTimer = 0;
  private attackComboStep = 0;
  private lastAttackAt = 0;
  private shakeTime = 0;
  private shakePower = 0;

  // Cooldowns & input
  private cooldowns: Record<AbilityId, number> = {
    focus_bolt: 0,
    quick_dash: 0,
    focus_pulse: 0,
    mute_shield: 0,
    time_bubble: 0,
    flow_state: 0,
  };
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
    j: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    shift: Phaser.Input.Keyboard.Key;
    q: Phaser.Input.Keyboard.Key;
    e: Phaser.Input.Keyboard.Key;
    esc: Phaser.Input.Keyboard.Key;
  };
  private mouseDown = false;
  private mouseWorldX = 0;
  private mouseWorldY = 0;

  // Gameplay entities
  private enemies: EnemyEntity[] = [];
  private boss: BossEntity | null = null;
  private projectiles: ProjectileEntity[] = [];
  private hazards: HazardZone[] = [];
  private collectibles: CollectibleEntity[] = [];
  private spawnWarnings: SpawnWarning[] = [];
  private floatingTexts: FloatingText[] = [];
  private particles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: number;
    size: number;
  }> = [];
  private pulseRings: Array<{
    x: number;
    y: number;
    maxRadius: number;
    life: number;
    maxLife: number;
    color: number;
  }> = [];

  // Mission progression
  private phase: HudSnapshot['phase'] = 'collect';
  private collectiblesGathered = 0;
  private waveCurrent = 0;
  private waveTotal = 2;
  private waveSpawnDelay = 0;
  private enemiesDefeated = 0;
  private score = 0;
  private focusSparks = 0;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private damageTaken = 0;
  private dashUses = 0;
  private abilityUses = 0;
  private elapsedSec = 0;
  private simTime = 0;
  private endAnimTimer = 0;
  private externalModalOpen = false;
  private bossIntroTimer = 0;
  private bossDefeatedFlag = false;
  private hudEmitAccum = 0;
  private idCounter = 0;
  private combatTracker = new CombatTracker();
  private groupThreadForBoss: GroupChatThread | null = null;
  private keydownHandler?: (e: KeyboardEvent) => void;

  constructor(callbacks: SceneCallbacks) {
    super('CampusScene');
    this.callbacks = callbacks;
  }

  preload(): void {
    // Load cohesive studio-illustrated campus art pack from local public/assets/campus/
    this.load.image('art_grass_tile', '/assets/campus/grass_tile.png');
    this.load.image('art_plaza_tile', '/assets/campus/plaza_tile.png');
    this.load.image('art_asphalt_tile', '/assets/campus/asphalt_tile.png');
    this.load.image('art_fountain', '/assets/campus/fountain.png');
    this.load.image('art_tree_oak', '/assets/campus/tree_oak.png');
    this.load.image('art_bldg_library', '/assets/campus/library.png');
    this.load.image('art_bldg_hostel', '/assets/campus/hostel.png');
    this.load.image('art_bldg_classroom', '/assets/campus/classroom.png');
    this.load.image('art_bldg_lab', '/assets/campus/lab.png');
    this.load.image('art_bldg_cafeteria', '/assets/campus/cafeteria.png');
    this.load.image('art_bldg_pavilion', '/assets/campus/pavilion.png');
  }

  create(): void {
    this.cameras.main.setBounds(42, 42, WORLD_WIDTH - 84, WORLD_HEIGHT - 84);
    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Prevent browser scrolling on arrow keys & Space
    this.keydownHandler = (e: KeyboardEvent) => {
      if (
        this.mode === 'playing' &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)
      ) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', this.keydownHandler, { passive: false });

    // Bake Day & Night campus maps once
    this.bakeCampusTextures();
    // Bake multi-frame crisp Canvas2D spritesheets for all 7 enemy types
    this.bakeEnemyTextures();

    this.groundImage = this.add.image(0, 0, this.dayTexKey).setOrigin(0, 0).setDepth(0);

    // Animated fountain ripples
    this.fountainGfx = this.add.graphics().setDepth(1);
    this.deliveryMarkerGfx = this.add.graphics().setDepth(2);
    this.deliveryLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '14px',
        color: '#FFFDF8',
        backgroundColor: '#1B2230',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 1)
      .setDepth(2000)
      .setVisible(false);

    // Build ambient animated world props
    this.buildAmbientWorld();

    // Player live CanvasTexture
    this.playerCanvas = document.createElement('canvas');
    this.playerCanvas.width = 176;
    this.playerCanvas.height = 176;
    this.playerCtx = this.playerCanvas.getContext('2d')!;
    if (this.textures.exists(PLAYER_TEX_KEY)) this.textures.remove(PLAYER_TEX_KEY);
    this.textures.addCanvas(PLAYER_TEX_KEY, this.playerCanvas);
    this.playerImage = this.add
      .image(this.playerX, this.playerY, PLAYER_TEX_KEY)
      .setOrigin(0.5, 0.84)
      .setDisplaySize(108, 108)
      .setDepth(Math.max(100, this.playerY));

    // Shared dynamic FX & night firefly layers
    this.fxGfx = this.add.graphics().setDepth(2200);
    this.nightFirefliesGfx = this.add.graphics().setDepth(2300);
    this.birdGfx = this.add.graphics().setDepth(2400);

    // Setup keyboard & mouse input
    const kb = this.input.keyboard!;
    this.keys = {
      w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      j: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      q: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      e: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
    };

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.mode !== 'playing' || this.paused || this.ended) return;
      if (pointer.leftButtonDown()) {
        AudioManager.unlock();
        this.mouseDown = true;
      }
    });
    this.input.on('pointerup', () => {
      this.mouseDown = false;
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.mouseWorldX = pointer.worldX;
      this.mouseWorldY = pointer.worldY;
    });

    this.keys.esc.on('down', () => {
      if (this.externalModalOpen) return;
      if (this.mode === 'playing' && !this.ended) {
        this.setPaused(!this.paused);
      }
    });

    // Start in gentle animated menu panorama
    this.enterMenuMode();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.keydownHandler) window.removeEventListener('keydown', this.keydownHandler);
    });
  }

  private getImg(key: string): HTMLImageElement | null {
    if (!this.textures.exists(key)) return null;
    const src = this.textures.get(key).getSourceImage();
    return src instanceof HTMLImageElement ? src : null;
  }

  private bakeCampusTextures(): void {
    const assets = {
      grassTile: this.getImg('art_grass_tile'),
      plazaTile: this.getImg('art_plaza_tile'),
      asphaltTile: this.getImg('art_asphalt_tile'),
      fountain: this.getImg('art_fountain'),
      buildings: {
        library: this.getImg('art_bldg_library'),
        hostel: this.getImg('art_bldg_hostel'),
        classroom: this.getImg('art_bldg_classroom'),
        lab: this.getImg('art_bldg_lab'),
        cafeteria: this.getImg('art_bldg_cafeteria'),
        pavilion: this.getImg('art_bldg_pavilion'),
      },
    };
    if (!this.textures.exists(this.dayTexKey)) {
      this.textures.addCanvas(this.dayTexKey, renderCampusBaseCanvas('day', assets));
    }
    if (!this.textures.exists(this.nightTexKey)) {
      this.textures.addCanvas(this.nightTexKey, renderCampusBaseCanvas('night', assets));
    }
  }

  private bakeEnemyTextures(): void {
    const types: EnemyType[] = [
      'ping_sprite',
      'heartbound',
      'fomo_runner',
      'scroll_slime',
      'group_chat_gremlin',
      'fomo_beast',
      'group_chat_hydra',
    ];
    for (const type of types) {
      const key = `enemy_${type}`;
      if (this.textures.exists(key)) continue;
      const frameSize = 128;
      const frames = 10;
      const sheet = document.createElement('canvas');
      sheet.width = frameSize * frames;
      sheet.height = frameSize;
      const ctx = sheet.getContext('2d')!;
      for (let i = 0; i < frames; i++) {
        ctx.save();
        ctx.translate(i * frameSize, 0);
        // Full 0..2*PI cyclic progression so every frame is a distinct pose!
        drawEnemyFrame(ctx, frameSize, type, (i / frames) * Math.PI * 2, false, false);
        ctx.restore();
      }
      const tex = this.textures.addCanvas(key, sheet);
      if (tex) {
        for (let i = 0; i < frames; i++) {
          tex.add(String(i), 0, i * frameSize, 0, frameSize, frameSize);
        }
      }
    }
  }

  private buildAmbientWorld(): void {
    // Lush hand-painted Ghibli oak trees with organic scale/flip/tint variation
    for (const p of PROPS) {
      if (p.kind === 'tree') {
        const v = p.variant ?? 0;
        const size = v === 0 ? 156 : v === 1 ? 142 : 168;
        const shadow = this.add
          .ellipse(p.x + 12, p.y + 8, size * 0.62, size * 0.24, 0x101824, this.timeOfDay === 'night' ? 0.42 : 0.24)
          .setDepth(4);
        const crown = this.add
          .image(p.x, p.y + 10, 'art_tree_oak')
          .setOrigin(0.5, 0.90)
          .setDisplaySize(size, size * 0.98)
          .setFlipX(v === 1)
          .setDepth(p.y + 18);
        this.applyTreeTint(crown, v, this.timeOfDay === 'night');
        this.ambientTrees.push({
          crown,
          shadow,
          baseX: p.x,
          baseY: p.y + 10,
          baseAngle: (v - 1) * 1.4,
          variant: v,
          phase: Math.random() * Math.PI * 2,
        });
      } else if (p.kind === 'flag') {
        const gfx = this.add.graphics().setPosition(p.x, p.y).setDepth(p.y);
        this.ambientFlags.push({
          gfx,
          x: p.x,
          y: p.y,
          color: p.variant === 0 ? 0xe85d3f : 0x1f7a8c,
          phase: (p.variant ?? 0) * 1.4,
        });
      }
    }

    // Calm strolling background students in safe quad / sidewalk areas
    const npcConfigs = [
      { x: 1050, y: 690, minX: 980, maxX: 1120, shirt: 0xf0a202 },
      { x: 1320, y: 900, minX: 1260, maxX: 1410, shirt: 0x2a9d8f },
      { x: 320, y: 1255, minX: 250, maxX: 520, shirt: 0xe0527b },
      { x: 1920, y: 365, minX: 1800, maxX: 2120, shirt: 0x3b6fb6 },
    ];
    for (let i = 0; i < npcConfigs.length; i++) {
      const c = npcConfigs[i];
      const gfx = this.add.graphics().setPosition(c.x, c.y).setDepth(c.y);
      this.ambientNpcs.push({
        gfx,
        ...c,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 26 + i * 4,
        phase: i * 1.1,
      });
    }

    // Drifting soft cloud shadows (daytime atmosphere)
    for (let i = 0; i < 4; i++) {
      const ellipse = this.add
        .ellipse(i * 680 + 180, 260 + (i % 2) * 560, 320, 150, 0x182536, 0.055)
        .setDepth(2100);
      this.clouds.push({ gfx: ellipse, speed: 14 + i * 3 });
    }
  }

  private applyTreeTint(img: Phaser.GameObjects.Image, variant: number, isNight: boolean): void {
    if (isNight) {
      img.setTint(variant % 3 === 2 ? 0x5c7c94 : 0x4e6c85);
    } else if (variant % 3 === 1) {
      img.setTint(0xf2ffe0); // Sunlit warm lime-emerald
    } else if (variant % 3 === 2) {
      img.setTint(0xfff0d2); // Golden afternoon warmth
    } else {
      img.clearTint();
    }
  }

  public setPreferences(opts: {
    character: CharacterId;
    envPref: EnvironmentPref;
    reducedMotion: boolean;
    upgrade: UpgradeId | null;
  }): void {
    this.character = opts.character;
    this.envPref = opts.envPref;
    this.reducedMotion = opts.reducedMotion;
    this.upgrade = opts.upgrade;
    this.applyTimeOfDay(this.resolveTimeOfDay());
  }

  private resolveTimeOfDay(): TimeOfDay {
    if (this.envPref === 'day') return 'day';
    if (this.envPref === 'night') return 'night';
    return this.mission?.defaultTimeOfDay || 'day';
  }

  private applyTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    if (this.groundImage) {
      this.groundImage.setTexture(tod === 'night' ? this.nightTexKey : this.dayTexKey);
    }
    for (const tree of this.ambientTrees) {
      this.applyTreeTint(tree.crown, tree.variant, tod === 'night');
      tree.shadow.setAlpha(tod === 'night' ? 0.42 : 0.24);
    }
    for (const c of this.clouds) {
      c.gfx.setVisible(tod === 'day');
    }
  }

  public enterMenuMode(): void {
    this.mode = 'menu';
    this.paused = false;
    this.ended = false;
    this.clearDynamicEntities();
    this.playerImage.setVisible(false);
    this.deliveryMarkerGfx.clear();
    this.deliveryLabel.setVisible(false);
    this.applyTimeOfDay(this.resolveTimeOfDay());
    this.cameras.main.stopFollow();
    this.cameras.main.setZoom(0.84);
    this.cameras.main.centerOn(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y);
    AudioManager.setMood('menu');
  }

  public startMission(opts: {
    mission: MissionConfig;
    character: CharacterId;
    unlockedAbilities: AbilityId[];
    upgrade: UpgradeId | null;
    envPref: EnvironmentPref;
    reducedMotion: boolean;
    aiSource: 'gemini' | 'local';
    groupThread?: GroupChatThread;
  }): void {
    this.clearDynamicEntities();
    this.mode = 'playing';
    this.paused = false;
    this.ended = false;
    this.mission = opts.mission;
    this.character = opts.character;
    this.upgrade = opts.upgrade;
    this.envPref = opts.envPref;
    this.reducedMotion = opts.reducedMotion;
    this.aiSource = opts.aiSource;
    this.groupThreadForBoss = opts.groupThread || null;

    this.unlockedAbilities = new Set<AbilityId>([
      'focus_bolt',
      'quick_dash',
      ...opts.mission.unlockedAbilitiesOnStart,
      ...opts.unlockedAbilities,
    ]);

    // Pick best unlocked Q special
    if (this.unlockedAbilities.has('flow_state')) this.activeSpecial = 'flow_state';
    else if (this.unlockedAbilities.has('time_bubble')) this.activeSpecial = 'time_bubble';
    else if (this.unlockedAbilities.has('mute_shield')) this.activeSpecial = 'mute_shield';
    else this.activeSpecial = null;

    this.applyTimeOfDay(this.resolveTimeOfDay());

    // Place player near mission start location
    const start = LOCATION_CENTERS[opts.mission.location] || LOCATION_CENTERS.library;
    this.playerX = start.x;
    this.playerY = start.y + 38;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerFacing = Math.PI * 0.5;
    this.playerMaxHealth = opts.upgrade === 'deep_focus' ? 125 : 100;
    this.playerHealth = this.playerMaxHealth;
    this.playerShield = 0;
    this.invulnTimer = 1.0;
    this.hitFlashTimer = 0;
    this.dashTimer = 0;
    this.speedBoostTimer = 0;
    this.flowStateTimer = 0;
    this.shieldActiveTimer = 0;
    this.oneShotAnim = null;
    this.oneShotTimer = 0;
    this.hitStopTimer = 0;
    this.shakeTime = 0;

    (Object.keys(this.cooldowns) as AbilityId[]).forEach((k) => {
      this.cooldowns[k] = 0;
    });

    this.phase = 'collect';
    this.collectiblesGathered = 0;
    this.waveCurrent = 0;
    this.waveTotal = opts.mission.wavesBeforeBoss;
    this.waveSpawnDelay = opts.mission.levelNumber === 1 ? 3.8 : 2.6;
    this.enemiesDefeated = 0;
    this.score = 0;
    this.focusSparks = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.damageTaken = 0;
    this.dashUses = 0;
    this.abilityUses = 0;
    this.elapsedSec = 0;
    this.endAnimTimer = 0;
    this.bossIntroTimer = 0;
    this.bossDefeatedFlag = false;
    this.combatTracker.reset();
    this.difficultyMod = {
      spawnCountDelta: 0,
      enemySpeedScale: 1,
      eliteChanceBonus: 0,
      reason: 'Opening wave',
      source: 'local',
    };

    this.playerImage.setPosition(this.playerX, this.playerY).setVisible(true);
    this.cameras.main.setZoom(0.90);
    this.cameras.main.centerOn(this.playerX, this.playerY);
    this.cameras.main.startFollow(this.playerImage, true, 0.1, 0.1);

    this.spawnMissionCollectibles();
    this.spawnBonusPowerUps();
    AudioManager.setMood('explore');

    // Emit opening mission notification
    this.callbacks.onNotification({
      id: `mission-start-${Date.now()}`,
      senderName: 'Campus Portal',
      senderTag: 'CP',
      senderColor: '#1F7A8C',
      senderIcon: 'book',
      text: `${opts.mission.title}: Collect ${opts.mission.requiredCollectibles} ${opts.mission.collectibleLabel}!`,
      category: 'academic',
      timestamp: Date.now(),
    });

    this.emitHud();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    this.mouseDown = false;
    this.emitHud();
  }

  public setAiSource(source: 'gemini' | 'local'): void {
    this.aiSource = source;
  }

  public applyMissionAdaptation(adapted: MissionConfig): void {
    if (!this.mission || this.mission.levelNumber !== adapted.levelNumber) return;
    this.mission = {
      ...this.mission,
      title: adapted.title,
      subtitle: adapted.subtitle,
      description: adapted.description,
      source: adapted.source,
    };
    this.aiSource = adapted.source;
    this.emitHud();
  }

  public setExternalModalOpen(open: boolean): void {
    this.externalModalOpen = open;
  }

  public setBossThread(thread: GroupChatThread): void {
    this.groupThreadForBoss = thread;
  }

  public selectSpecial(ability: AbilityId): void {
    if (this.unlockedAbilities.has(ability) && ['mute_shield', 'time_bubble', 'flow_state'].includes(ability)) {
      this.activeSpecial = ability;
      this.emitHud();
    }
  }

  private clearDynamicEntities(): void {
    for (const e of this.enemies) {
      e.sprite.destroy();
      e.hpBarBg.destroy();
      e.hpBarFill.destroy();
      e.bubbleText.destroy();
    }
    this.enemies = [];

    if (this.boss) {
      this.boss.image.destroy();
      for (const c of this.boss.clones) c.image.destroy();
      if (this.textures.exists(this.boss.texKey)) this.textures.remove(this.boss.texKey);
      this.boss = null;
    }

    for (const p of this.projectiles) p.gfx.destroy();
    this.projectiles = [];

    for (const h of this.hazards) h.gfx.destroy();
    this.hazards = [];

    for (const c of this.collectibles) c.gfx.destroy();
    this.collectibles = [];

    for (const w of this.spawnWarnings) w.gfx.destroy();
    this.spawnWarnings = [];

    for (const ft of this.floatingTexts) ft.text.destroy();
    this.floatingTexts = [];

    this.particles = [];
    this.pulseRings = [];
    if (this.fxGfx) this.fxGfx.clear();
  }

  private spawnMissionCollectibles(): void {
    if (!this.mission) return;
    const spots = LOCATION_COLLECTIBLE_SPOTS[this.mission.location] || LOCATION_COLLECTIBLE_SPOTS.quad;
    const count = Math.min(this.mission.requiredCollectibles, spots.length);
    for (let i = 0; i < count; i++) {
      this.createCollectible(spots[i].x, spots[i].y, this.mission.collectibleKind, true);
    }
    // If mission asks for more than primary spots, place extras along Main Avenue / Quad
    const extras = [
      { x: 1200, y: 640 },
      { x: 760, y: 795 },
    ];
    for (let i = count; i < this.mission.requiredCollectibles; i++) {
      const p = extras[(i - count) % extras.length];
      this.createCollectible(p.x, p.y, this.mission.collectibleKind, true);
    }
  }

  private spawnBonusPowerUps(): void {
    // Reward Hostel Road (safer route) & Main Avenue with optional pickups!
    this.createCollectible(900, 1175, 'focus_spark', false);
    this.createCollectible(1300, 1175, 'health_pickup', false);
    this.createCollectible(1580, 1175, 'shield_energy', false);
    this.createCollectible(720, 795, 'speed_boost', false);
    this.createCollectible(1680, 795, 'focus_spark', false);
    this.createCollectible(1195, 440, 'focus_spark', false);
  }

  private createCollectible(x: number, y: number, kind: CollectibleKind, isMission: boolean): void {
    const c = this.add.container(x, y).setDepth(y - 4);
    const g = this.add.graphics();
    const glowColor = isMission
      ? 0xf4b942
      : kind === 'health_pickup'
        ? 0x45c4b0
        : kind === 'shield_energy'
          ? 0x3fd8c9
          : kind === 'speed_boost'
            ? 0xe85d3f
            : 0xf7c948;

    g.fillStyle(glowColor, 0.25);
    g.fillCircle(0, 0, isMission ? 24 : 17);
    g.lineStyle(2.5, 0x1b2230, 1);

    if (isMission) {
      // Crisp glowing document / component card icon
      g.fillStyle(0xfffdf6, 1);
      g.fillRoundedRect(-12, -15, 24, 30, 5);
      g.strokeRoundedRect(-12, -15, 24, 30, 5);
      g.fillStyle(kind === 'circuit_component' ? 0x1f9d8f : 0xe85d3f, 1);
      g.fillRect(-7, -9, 14, 5);
      g.fillStyle(0x3b6fb6, 1);
      g.fillRect(-7, 0, 14, 3);
      g.fillRect(-7, 6, 10, 3);
    } else if (kind === 'health_pickup') {
      g.fillStyle(0x45c4b0, 1);
      g.fillCircle(0, 0, 12);
      g.strokeCircle(0, 0, 12);
      g.fillStyle(0xffffff, 1);
      g.fillRect(-2.5, -6.5, 5, 13);
      g.fillRect(-6.5, -2.5, 13, 5);
    } else if (kind === 'shield_energy') {
      g.fillStyle(0x1f7a8c, 1);
      g.fillCircle(0, 0, 12);
      g.strokeCircle(0, 0, 12);
      g.fillStyle(0x7ff0e6, 1);
      g.fillCircle(0, 0, 6);
    } else if (kind === 'speed_boost') {
      g.fillStyle(0xe85d3f, 1);
      g.fillTriangle(-8, 10, 2, -10, 8, 2);
      g.strokeTriangle(-8, 10, 2, -10, 8, 2);
    } else {
      // Focus spark diamond
      g.fillStyle(0xf4b942, 1);
      g.fillPoints(
        [
          new Phaser.Geom.Point(0, -11),
          new Phaser.Geom.Point(9, 0),
          new Phaser.Geom.Point(0, 11),
          new Phaser.Geom.Point(-9, 0),
        ],
        true
      );
      g.strokePoints(
        [
          new Phaser.Geom.Point(0, -11),
          new Phaser.Geom.Point(9, 0),
          new Phaser.Geom.Point(0, 11),
          new Phaser.Geom.Point(-9, 0),
        ],
        true
      );
    }

    c.add(g);
    this.collectibles.push({ gfx: c, x, y, kind, isMission, bobOffset: Math.random() * 6 });
  }

  update(_time: number, rawDelta: number): void {
    const dt = Math.min(0.05, rawDelta / 1000);
    this.simTime += dt;

    // Ambient world animations run softly even in menu mode
    this.updateAmbientWorld(dt);

    if (this.mode === 'menu') {
      // Gentle living campus camera pan
      const panX = FOUNTAIN_CENTER.x + Math.sin(this.simTime * 0.18) * 320;
      const panY = FOUNTAIN_CENTER.y + Math.cos(this.simTime * 0.14) * 140;
      this.cameras.main.centerOn(panX, panY);
      return;
    }

    if (this.paused) {
      return;
    }

    if (this.ended) {
      this.endAnimTimer += dt;
      this.renderPlayerSprite(0);
      return;
    }

    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      return;
    }

    this.elapsedSec += dt;
    this.updateTimers(dt);
    this.updatePlayer(dt);
    this.updateSpawnWarnings(dt);
    this.updateWaveDirector(dt);
    this.updateCollectibles(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updateHazards(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.renderDeliveryMarker();
    this.renderPlayerSprite(Math.hypot(this.playerVx, this.playerVy));

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const mag = this.reducedMotion ? this.shakePower * 0.2 : this.shakePower;
      this.cameras.main.setFollowOffset(
        (Math.random() - 0.5) * mag * 2,
        (Math.random() - 0.5) * mag * 2
      );
    } else {
      this.cameras.main.setFollowOffset(0, 0);
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateAmbientWorld(dt: number): void {
    const t = this.simTime;
    const isNight = this.timeOfDay === 'night';

    // Fountain water ripples
    this.fountainGfx.clear();
    for (let i = 0; i < 3; i++) {
      const r = 18 + ((t * 22 + i * 16) % 40);
      const a = Math.max(0, 1 - (r - 18) / 40) * 0.45;
      this.fountainGfx.lineStyle(2, 0xffffff, a);
      this.fountainGfx.strokeCircle(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, r);
    }
    this.fountainGfx.fillStyle(0xdcf6ff, 0.75);
    this.fountainGfx.fillCircle(FOUNTAIN_CENTER.x, FOUNTAIN_CENTER.y, 5 + Math.sin(t * 7) * 2);

    // Subtle breeze sway on oak tree canopies
    if (!this.reducedMotion) {
      for (const tree of this.ambientTrees) {
        tree.crown.setAngle(tree.baseAngle + Math.sin(t * 1.15 + tree.phase) * 1.35);
      }
    }

    // Waving Quad flags
    for (const f of this.ambientFlags) {
      f.gfx.clear();
      f.gfx.fillStyle(0x2c3548, 1);
      f.gfx.fillRect(-2, -52, 4, 54);
      const wave = Math.sin(t * 4.5 + f.phase) * 5;
      f.gfx.fillStyle(f.color, 1);
      f.gfx.fillPoints(
        [
          new Phaser.Geom.Point(2, -50),
          new Phaser.Geom.Point(34, -44 + wave),
          new Phaser.Geom.Point(2, -32),
        ],
        true
      );
      f.gfx.lineStyle(1.6, 0x1b2230, 1);
      f.gfx.strokePoints(
        [
          new Phaser.Geom.Point(2, -50),
          new Phaser.Geom.Point(34, -44 + wave),
          new Phaser.Geom.Point(2, -32),
        ],
        true
      );
    }

    // Safe background strolling students with articulated legs, backpacks & hair
    for (const n of this.ambientNpcs) {
      n.x += n.dir * n.speed * dt;
      if (n.x < n.minX) n.dir = 1;
      if (n.x > n.maxX) n.dir = -1;
      n.gfx.setPosition(n.x, n.y).setDepth(n.y);
      n.gfx.clear();
      const stride = Math.sin(t * 6.5 + n.phase);
      const bob = Math.abs(stride) * 2.1;
      // Ground shadow
      n.gfx.fillStyle(0x16202e, 0.24);
      n.gfx.fillEllipse(0, 8, 20, 6.5);
      // Animated legs
      n.gfx.fillStyle(0x283244, 1);
      n.gfx.fillRoundedRect(-5, -1 + stride * 2.5, 4.2, 8, 2);
      n.gfx.fillRoundedRect(0.8, -1 - stride * 2.5, 4.2, 8, 2);
      // Mini backpack behind directional side
      n.gfx.fillStyle(0x6e4a2e, 1);
      n.gfx.fillRoundedRect(n.dir > 0 ? -10 : 4, -15 - bob, 6, 11, 2.5);
      // Torso jacket
      n.gfx.fillStyle(n.shirt, 1);
      n.gfx.fillRoundedRect(-7, -16 - bob, 14, 16, 4.5);
      n.gfx.lineStyle(1.6, 0x1b2230, 1);
      n.gfx.strokeRoundedRect(-7, -16 - bob, 14, 16, 4.5);
      // Head + hair cap
      n.gfx.fillStyle(0xf2c39f, 1);
      n.gfx.fillCircle(0, -23 - bob, 7.2);
      n.gfx.strokeCircle(0, -23 - bob, 7.2);
      n.gfx.fillStyle(0x2a2633, 1);
      n.gfx.fillEllipse(0, -26.5 - bob, 13, 6.5);
    }

    // Clouds (day)
    if (!isNight && !this.reducedMotion) {
      for (const c of this.clouds) {
        c.gfx.x += c.speed * dt;
        if (c.gfx.x > WORLD_WIDTH + 220) c.gfx.x = -220;
      }
    }

    // Crossing sky birds
    this.birdX += dt * 78;
    if (this.birdX > WORLD_WIDTH + 200) {
      this.birdX = -150;
      this.birdY = 180 + Math.random() * 900;
    }
    this.birdGfx.clear();
    if (!isNight) {
      this.birdGfx.lineStyle(2, 0x243044, 0.45);
      for (let i = 0; i < 3; i++) {
        const bx = this.birdX - i * 28;
        const by = this.birdY + Math.sin(t * 6 + i) * 6 + i * 12;
        const flap = Math.sin(t * 10 + i * 1.3) * 5;
        this.birdGfx.beginPath();
        this.birdGfx.moveTo(bx - 8, by + flap);
        this.birdGfx.lineTo(bx, by);
        this.birdGfx.lineTo(bx + 8, by + flap);
        this.birdGfx.strokePath();
      }
    }

    // Ambient floating fireflies (night) & drifting golden leaf/blossom petals (day)!
    this.nightFirefliesGfx.clear();
    if (!this.reducedMotion) {
      if (isNight) {
        for (let i = 0; i < 28; i++) {
          const fx = ((i * 223 + t * (10 + (i % 5) * 3)) % (WORLD_WIDTH - 120)) + 60;
          const fy = ((i * 179 + Math.sin(t * 1.3 + i) * 28) % (WORLD_HEIGHT - 120)) + 60;
          const a = 0.25 + 0.55 * Math.abs(Math.sin(t * 2.2 + i));
          this.nightFirefliesGfx.fillStyle(i % 2 === 0 ? 0xffe48f : 0x7ff0e6, a);
          this.nightFirefliesGfx.fillCircle(fx, fy, 3.0);
        }
      } else {
        for (let i = 0; i < 22; i++) {
          const px = ((i * 263 + t * (22 + (i % 4) * 5)) % (WORLD_WIDTH - 100)) + 50;
          const py = ((i * 191 + t * (12 + (i % 3) * 4) + Math.sin(t * 1.8 + i) * 18) % (WORLD_HEIGHT - 100)) + 50;
          this.nightFirefliesGfx.fillStyle(i % 3 === 0 ? 0xffc6d6 : i % 3 === 1 ? 0xfff3b0 : 0xa5e89a, 0.72);
          this.nightFirefliesGfx.fillEllipse(px, py, 7, 3.5);
        }
      }
    }
  }

  private updateTimers(dt: number): void {
    const cdScale =
      (this.flowStateTimer > 0 ? 1.55 : 1) * (this.upgrade === 'deep_focus' ? 1.25 : 1);
    for (const k of Object.keys(this.cooldowns) as AbilityId[]) {
      if (this.cooldowns[k] > 0) this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt * 1000 * cdScale);
    }
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;
    if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt;
    if (this.flowStateTimer > 0) this.flowStateTimer -= dt;
    if (this.shieldActiveTimer > 0) {
      this.shieldActiveTimer -= dt;
      if (this.shieldActiveTimer <= 0 && this.playerShield > 0) {
        this.playerShield = Math.max(0, this.playerShield - 12);
      }
    }
    if (this.oneShotTimer > 0) {
      this.oneShotTimer -= dt;
      if (this.oneShotTimer <= 0) this.oneShotAnim = null;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.bossIntroTimer > 0) {
      this.bossIntroTimer -= dt;
    }
  }

  private updatePlayer(dt: number): void {
    // Normalized 8-direction movement
    let ix = 0;
    let iy = 0;
    if (this.keys.a.isDown || this.keys.left.isDown) ix -= 1;
    if (this.keys.d.isDown || this.keys.right.isDown) ix += 1;
    if (this.keys.w.isDown || this.keys.up.isDown) iy -= 1;
    if (this.keys.s.isDown || this.keys.down.isDown) iy += 1;
    const len = Math.hypot(ix, iy);
    if (len > 0) {
      ix /= len;
      iy /= len;
      this.idleTimer = 0;
      this.playerFacing = Math.atan2(iy, ix);
    } else {
      this.idleTimer += dt;
    }

    // Check if inside Scroll Slime slow zone
    let slowed = false;
    for (const h of this.hazards) {
      if (h.kind === 'slime_slow') {
        const d = Math.hypot(this.playerX - h.x, this.playerY - h.y);
        if (d < h.radius) {
          slowed = true;
          break;
        }
      }
    }

    const baseSpeed = 248;
    const speedMult =
      (this.speedBoostTimer > 0 ? 1.32 : 1) *
      (this.flowStateTimer > 0 ? 1.2 : 1) *
      (slowed ? 0.62 : 1);

    // Quick Dash activation
    if (Phaser.Input.Keyboard.JustDown(this.keys.shift) && this.cooldowns.quick_dash <= 0) {
      this.cooldowns.quick_dash = ABILITY_META.quick_dash.cooldownMs;
      this.dashTimer = 0.19;
      this.invulnTimer = Math.max(this.invulnTimer, 0.25);
      this.dashDirX = len > 0 ? ix : Math.cos(this.playerFacing);
      this.dashDirY = len > 0 ? iy : Math.sin(this.playerFacing);
      this.triggerOneShot('dash', 0.22);
      this.dashUses += 1;
      AudioManager.playDash();
      this.spawnBurst(this.playerX, this.playerY - 12, 0x3fd8c9, 8);
    }

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.playerVx = this.dashDirX * 610;
      this.playerVy = this.dashDirY * 610;
    } else {
      const targetVx = ix * baseSpeed * speedMult;
      const targetVy = iy * baseSpeed * speedMult;
      const accel = len > 0 ? 14 : 16;
      this.playerVx += (targetVx - this.playerVx) * Math.min(1, accel * dt);
      this.playerVy += (targetVy - this.playerVy) * Math.min(1, accel * dt);
      if (len > 0) AudioManager.playFootstep();
    }

    // Slide-safe collision resolution against buildings, fountain & tree trunks
    const nextX = this.playerX + this.playerVx * dt;
    if (!isPointBlocked(nextX, this.playerY, PLAYER_RADIUS)) this.playerX = nextX;
    const nextY = this.playerY + this.playerVy * dt;
    if (!isPointBlocked(this.playerX, nextY, PLAYER_RADIUS)) this.playerY = nextY;

    this.playerImage.setPosition(this.playerX, this.playerY).setDepth(Math.max(100, this.playerY));

    // Basic Attack (Focus Bolt): mouse left-click OR keyboard J
    const firingMouse = this.mouseDown;
    const firingKey = this.keys.j.isDown;
    if ((firingMouse || firingKey) && this.cooldowns.focus_bolt <= 0) {
      let aimAngle = this.playerFacing;
      if (firingMouse) {
        const ptr = this.input.activePointer;
        const wp = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
        this.mouseWorldX = wp.x;
        this.mouseWorldY = wp.y;
        aimAngle = Math.atan2(wp.y - (this.playerY - 24), wp.x - this.playerX);
        this.playerFacing = aimAngle;
      }
      this.fireFocusBolt(aimAngle);
    }

    // Focus Pulse (Space)
    if (
      Phaser.Input.Keyboard.JustDown(this.keys.space) &&
      this.unlockedAbilities.has('focus_pulse') &&
      this.cooldowns.focus_pulse <= 0
    ) {
      this.triggerFocusPulse();
    }

    // Equipped Special (Q)
    if (
      Phaser.Input.Keyboard.JustDown(this.keys.q) &&
      this.activeSpecial &&
      this.unlockedAbilities.has(this.activeSpecial) &&
      this.cooldowns[this.activeSpecial] <= 0
    ) {
      this.triggerSpecial(this.activeSpecial);
    }

    // Deliver / Interact (E)
    if (Phaser.Input.Keyboard.JustDown(this.keys.e) && this.phase === 'deliver' && this.mission) {
      const ds = DELIVERY_SPOTS[this.mission.deliveryLocation];
      if (Math.hypot(this.playerX - ds.x, this.playerY - ds.y) < 110) {
        this.startBossSequence();
      }
    }
  }

  private fireFocusBolt(angle: number): void {
    const now = this.simTime;
    if (now - this.lastAttackAt > 1.15) this.attackComboStep = 0;
    const step = this.attackComboStep;
    this.attackComboStep = (this.attackComboStep + 1) % 3;
    this.lastAttackAt = now;

    const rateScale = this.flowStateTimer > 0 ? 0.62 : 1;
    this.cooldowns.focus_bolt = ABILITY_META.focus_bolt.cooldownMs * rateScale * (step === 2 ? 1.12 : 1);
    const baseDmg = (this.upgrade === 'deep_focus' ? 1.25 : 1) * (step === 2 ? 1.35 : 1);
    const speed = step === 2 ? 660 : 590;
    const sx = this.playerX + Math.cos(angle) * 28;
    const sy = this.playerY - 28 + Math.sin(angle) * 20;
    const primary = this.character === 'boy' ? 0x2ec4b6 : 0xf4b942;
    const accent = this.character === 'boy' ? 0xfffdf6 : 0xe0527b;

    const gfx = this.add.graphics().setDepth(2150);

    // Sweeping close-range stylus ink-slash arc right in front of the player!
    if (step === 0 || step === 1) {
      const swing = this.add.graphics().setDepth(2140);
      const dir = step === 0 ? 1 : -1;
      swing.lineStyle(7, primary, 0.92);
      swing.beginPath();
      swing.arc(
        this.playerX + Math.cos(angle) * 14,
        this.playerY - 28 + Math.sin(angle) * 12,
        42,
        angle - 0.72 * dir,
        angle + 0.52 * dir,
        dir < 0
      );
      swing.strokePath();
      swing.lineStyle(2.5, 0xffffff, 0.95);
      swing.strokePath();
      this.tweens.add({
        targets: swing,
        alpha: 0,
        scaleX: 1.18,
        scaleY: 1.18,
        duration: 145,
        onComplete: () => swing.destroy(),
      });

      // Tapered directional ink-slash wave projectile (NO generic circles!)
      gfx.fillStyle(primary, 0.95);
      gfx.beginPath();
      gfx.moveTo(18, 0);
      gfx.lineTo(-4, -13 * dir);
      gfx.lineTo(2, 0);
      gfx.lineTo(-4, 13 * dir);
      gfx.closePath();
      gfx.fillPath();
      gfx.lineStyle(2.2, 0x1a202e, 1);
      gfx.strokePath();
      // Inner sharp white ink edge
      gfx.fillStyle(0xffffff, 0.9);
      gfx.beginPath();
      gfx.moveTo(14, 0);
      gfx.lineTo(0, -6 * dir);
      gfx.lineTo(3, 0);
      gfx.closePath();
      gfx.fillPath();
      // Trailing ink wisp
      gfx.lineStyle(2.5, primary, 0.55);
      gfx.lineBetween(-2, 0, -18, 0);
    } else {
      // Attack 3 — FOCUS THRUST: Folded Origami Paper-Plane Dart!
      gfx.fillStyle(0xfffdf6, 1);
      gfx.beginPath();
      gfx.moveTo(20, 0);
      gfx.lineTo(-14, -12);
      gfx.lineTo(-7, 0);
      gfx.lineTo(-14, 12);
      gfx.closePath();
      gfx.fillPath();
      gfx.lineStyle(2.2, 0x1a202e, 1);
      gfx.strokePath();
      // Shaded lower wing fold + accent stripe
      gfx.fillStyle(accent, 0.9);
      gfx.beginPath();
      gfx.moveTo(18, 0);
      gfx.lineTo(-12, 10);
      gfx.lineTo(-7, 0);
      gfx.closePath();
      gfx.fillPath();
      gfx.lineStyle(1.6, primary, 1);
      gfx.lineBetween(18, 0, -8, 0);
      // Slipstream ribbon lines behind dart
      gfx.lineStyle(2, primary, 0.5);
      gfx.lineBetween(-15, -4, -29, -4);
      gfx.lineBetween(-15, 4, -26, 4);
      this.spawnBurst(sx, sy, 0xfffdf6, 4);
    }

    gfx.setRotation(angle);
    gfx.setPosition(sx, sy);

    this.projectiles.push({
      gfx,
      x: sx,
      y: sy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: step === 2 ? 12 : 10,
      fromPlayer: true,
      damage: baseDmg,
      life: 1.05,
      color: primary,
      attackerId: 'player',
      attackerType: 'ping_sprite',
      isBoss: false,
    });

    if (this.oneShotAnim !== 'dash') {
      this.triggerOneShot('attack', step === 2 ? 0.28 : 0.22);
    }
    AudioManager.playShoot();
  }

  private triggerFocusPulse(): void {
    this.cooldowns.focus_pulse = ABILITY_META.focus_pulse.cooldownMs;
    this.abilityUses += 1;
    this.triggerOneShot('special', 0.34);
    AudioManager.playPulse();
    this.shake(6, 0.16);
    this.spawnRingEffect(this.playerX, this.playerY - 12, 165, 0x3fd8c9);

    const pulseRadius = 170;
    // Snapshot list because Chain Pulse upgrade can remove a second enemy mid-loop
    const pulseTargets = [...this.enemies];
    for (const e of pulseTargets) {
      if (!this.enemies.includes(e)) continue;
      const dx = e.x - this.playerX;
      const dy = e.y - this.playerY;
      const d = Math.hypot(dx, dy);
      if (d < pulseRadius && d > 0.01) {
        e.knockVx = (dx / d) * 380;
        e.knockVy = (dy / d) * 380;
        this.damageEnemy(e, 1.5);
      }
    }
    if (this.boss) {
      const dx = this.boss.x - this.playerX;
      const dy = this.boss.y - this.playerY;
      const d = Math.hypot(dx, dy);
      if (d < pulseRadius + this.boss.radius) {
        this.damageBoss(2);
      }
    }
    // Clear nearby enemy projectiles!
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (!p.fromPlayer && Math.hypot(p.x - this.playerX, p.y - this.playerY) < pulseRadius) {
        this.spawnBurst(p.x, p.y, 0x3fd8c9, 4);
        p.gfx.destroy();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private triggerSpecial(id: AbilityId): void {
    this.cooldowns[id] = ABILITY_META[id].cooldownMs;
    this.abilityUses += 1;
    this.triggerOneShot('special', 0.35);

    if (id === 'mute_shield') {
      this.playerShield = this.playerMaxShield;
      this.shieldActiveTimer = 5.5;
      AudioManager.playShield();
      this.spawnRingEffect(this.playerX, this.playerY - 12, 74, 0x3fd8c9);
      this.spawnFloatingText(this.playerX, this.playerY - 64, 'MUTE SHIELD!', '#1F7A8C');
    } else if (id === 'time_bubble') {
      AudioManager.playTimeBubble();
      const gfx = this.add.graphics().setDepth(3);
      this.hazards.push({
        gfx,
        x: this.playerX,
        y: this.playerY,
        radius: 175,
        kind: 'time_bubble',
        timer: 5.5,
        maxTimer: 5.5,
        triggered: true,
        damage: 0,
        label: 'Time Bubble',
        attackerId: 'player',
        attackerType: 'hazard',
        isBoss: false,
      });
      this.spawnFloatingText(this.playerX, this.playerY - 64, 'TIME BUBBLE!', '#7C5CE0');
    } else if (id === 'flow_state') {
      this.flowStateTimer = 6.0;
      AudioManager.playFlowState();
      this.spawnRingEffect(this.playerX, this.playerY - 12, 110, 0xf4b942);
      this.spawnFloatingText(this.playerX, this.playerY - 64, 'FLOW STATE!', '#D98F00');
    }
  }

  private triggerOneShot(anim: CharacterVisualState['animState'], duration: number): void {
    this.oneShotAnim = anim;
    this.oneShotTimer = duration;
    this.oneShotDuration = duration;
  }

  private renderPlayerSprite(speed: number): void {
    let animState: CharacterVisualState['animState'] = 'idle';
    let animProgress = 0;

    if (this.ended) {
      animState = this.phase === 'victory' ? 'victory' : 'defeat';
      animProgress = this.phase === 'victory' ? 0 : Math.min(1, this.endAnimTimer / 0.65);
    } else if (this.oneShotAnim && this.oneShotTimer > 0) {
      animState = this.oneShotAnim;
      animProgress = 1 - this.oneShotTimer / Math.max(0.01, this.oneShotDuration);
    } else if (this.boss && this.bossIntroTimer > 0) {
      animState = 'boss_brace';
    } else if (speed > 175) {
      animState = 'run';
    } else if (speed > 26) {
      animState = 'walk';
    } else if (this.idleTimer > 2.8) {
      animState = 'idle_alt';
    }

    drawCharacterFrame(
      this.playerCtx,
      this.playerCanvas.width,
      this.playerCanvas.height,
      {
        character: this.character,
        animState,
        facingAngle: this.playerFacing,
        time: this.simTime,
        animProgress,
        speedRatio: Math.min(1, speed / 260),
        shieldActive: this.shieldActiveTimer > 0 || this.playerShield > 0,
        flowActive: this.flowStateTimer > 0,
        speedBoostActive: this.speedBoostTimer > 0,
        hitFlash: this.hitFlashTimer > 0,
      },
      1.56
    );
    const tex = this.textures.get(PLAYER_TEX_KEY) as Phaser.Textures.CanvasTexture;
    tex.refresh();
  }

  private updateCollectibles(dt: number): void {
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.gfx.y = c.y + Math.sin(this.simTime * 3.8 + c.bobOffset) * 5;
      if (Math.hypot(this.playerX - c.x, this.playerY - c.y) < 38) {
        c.gfx.destroy();
        this.collectibles.splice(i, 1);
        this.triggerOneShot('collect', 0.28);
        AudioManager.playPickup(c.isMission);

        if (c.isMission) {
          this.collectiblesGathered += 1;
          this.score += 150;
          this.spawnBurst(c.x, c.y, 0xf4b942, 12);
          this.spawnFloatingText(c.x, c.y - 26, `+1 ${this.mission?.collectibleLabel.replace(/s$/, '') || 'Item'}`, '#D98F00');
          if (this.mission && this.collectiblesGathered >= this.mission.requiredCollectibles) {
            if (this.waveCurrent >= this.waveTotal) {
              this.checkBossOrDelivery();
            } else {
              this.callbacks.onNotification({
                id: `all-items-${Date.now()}`,
                senderName: 'Campus Portal',
                senderTag: 'CP',
                senderColor: '#1E8A7D',
                senderIcon: 'book',
                text: 'All items collected! Survive the incoming wave to reach delivery.',
                category: 'academic',
                timestamp: Date.now(),
              });
            }
          }
        } else if (c.kind === 'health_pickup') {
          this.playerHealth = Math.min(this.playerMaxHealth, this.playerHealth + 26);
          this.spawnFloatingText(c.x, c.y - 24, '+26 HP', '#1E8A7D');
          this.spawnBurst(c.x, c.y, 0x45c4b0, 8);
        } else if (c.kind === 'shield_energy') {
          this.playerShield = this.playerMaxShield;
          this.shieldActiveTimer = Math.max(this.shieldActiveTimer, 4);
          this.spawnFloatingText(c.x, c.y - 24, 'SHIELD +', '#1F7A8C');
          this.spawnBurst(c.x, c.y, 0x3fd8c9, 8);
        } else if (c.kind === 'speed_boost') {
          this.speedBoostTimer = 6;
          this.spawnFloatingText(c.x, c.y - 24, 'SPEED BOOST!', '#E05336');
          this.spawnBurst(c.x, c.y, 0xe85d3f, 8);
        } else {
          this.focusSparks += 1;
          this.score += 75;
          this.spawnFloatingText(c.x, c.y - 24, '+SPARK', '#D98F00');
          this.spawnBurst(c.x, c.y, 0xf7c948, 8);
        }
      }
    }
  }

  private updateWaveDirector(dt: number): void {
    if (!this.mission || this.phase === 'boss' || this.phase === 'deliver') return;

    if (this.enemies.length === 0 && this.spawnWarnings.length === 0) {
      if (this.waveCurrent < this.waveTotal) {
        this.waveSpawnDelay -= dt;
        if (this.waveSpawnDelay <= 0) {
          this.launchNextWave();
        }
      } else if (this.collectiblesGathered >= this.mission.requiredCollectibles) {
        this.checkBossOrDelivery();
      }
    }
  }

  private checkBossOrDelivery(): void {
    if (!this.mission) return;
    // Level 2 Signature Intercept: The Cancelled Trip intercepts on the road between Hostel and Library!
    if (this.mission.bossInterceptOnRoute && !this.boss && !this.bossDefeatedFlag) {
      this.startBossSequence();
      return;
    }
    this.phase = 'deliver';
    AudioManager.setMood('explore');
    const ds = DELIVERY_SPOTS[this.mission.deliveryLocation];
    this.callbacks.onNotification({
      id: `deliver-hint-${Date.now()}`,
      senderName: 'Campus Portal',
      senderTag: 'CP',
      senderColor: '#1E8A7D',
      senderIcon: 'book',
      text: `Head to ${ds.label} and press E to submit!`,
      category: 'academic',
      timestamp: Date.now(),
    });
  }

  private launchNextWave(): void {
    if (!this.mission) return;
    this.waveCurrent += 1;
    this.phase = 'wave';
    AudioManager.setMood('combat');
    AudioManager.playWaveWarning();

    // Ask Gemini/local Encounter Director asynchronously for next adjustment (never blocks gameplay!)
    this.callbacks
      .onRequestEncounterAdjust({
        levelNumber: this.mission.levelNumber,
        levelTitle: this.mission.title,
        healthPct: this.playerHealth / this.playerMaxHealth,
        damageTaken: this.damageTaken,
        enemiesDefeated: this.enemiesDefeated,
        timeSec: this.elapsedSec,
        dashUses: this.dashUses,
        abilityUses: this.abilityUses,
        maxCombo: this.maxCombo,
        waveReached: this.waveCurrent,
        bossDefeated: false,
      })
      .then((mod) => {
        this.difficultyMod = clampDifficultyModifier(mod);
      })
      .catch(() => {
        this.difficultyMod = computeLocalDifficulty({
          levelNumber: this.mission!.levelNumber,
          levelTitle: this.mission!.title,
          healthPct: this.playerHealth / this.playerMaxHealth,
          damageTaken: this.damageTaken,
          enemiesDefeated: this.enemiesDefeated,
          timeSec: this.elapsedSec,
          dashUses: this.dashUses,
          abilityUses: this.abilityUses,
          maxCombo: this.maxCombo,
          waveReached: this.waveCurrent,
          bossDefeated: false,
        });
      });

    const baseCount = 3 + this.waveCurrent + Math.floor(this.mission.levelNumber * 0.6);
    const totalCount = Math.max(
      3,
      Math.min(MAX_ACTIVE_ENEMIES - this.enemies.length, baseCount + this.difficultyMod.spawnCountDelta)
    );

    // Choose multiple street spawn zones that are safely away from player
    const minDist = this.mission.levelNumber === 1 && this.waveCurrent === 1 ? 340 : 280;
    const validZones = SPAWN_ZONES.filter(
      (z) => Math.hypot(z.x - this.playerX, z.y - this.playerY) > minDist
    );
    const pool = validZones.length >= 2 ? validZones : SPAWN_ZONES;

    // Pick 2-3 distinct directions for multi-street arrival, honoring Gemini preferredRoute if set!
    const prefRoute = this.difficultyMod.preferredRoute;
    const preferredZones = prefRoute ? pool.filter((z) => z.routeId === prefRoute) : [];
    const orderedPool = [
      ...preferredZones.sort(() => Math.random() - 0.5),
      ...pool.filter((z) => !preferredZones.includes(z)).sort(() => Math.random() - 0.5),
    ];
    const shuffled = orderedPool.slice(0, Math.min(3, orderedPool.length));
    const enemyPool =
      this.difficultyMod.preferredEnemyMix && this.difficultyMod.preferredEnemyMix.length > 0
        ? Array.from(new Set([...this.difficultyMod.preferredEnemyMix, ...this.mission.enemyPool]))
        : this.mission.enemyPool;

    for (let i = 0; i < totalCount; i++) {
      const z = shuffled[i % shuffled.length];
      const ox = (Math.random() - 0.5) * 90;
      const oy = (Math.random() - 0.5) * 70;
      // Ensure wave spawns inside walkable margins near the player's side of campus
      const sx = Phaser.Math.Clamp(this.playerX + Phaser.Math.Clamp(z.x - this.playerX, -420, 420) + ox, 110, WORLD_WIDTH - 110);
      const sy = Phaser.Math.Clamp(this.playerY + Phaser.Math.Clamp(z.y - this.playerY, -300, 300) + oy, 360, WORLD_HEIGHT - 160);
      const fx = isPointBlocked(sx, sy, 22) ? z.x : sx;
      const fy = isPointBlocked(sx, sy, 22) ? z.y : sy;

      let type = enemyPool[Math.floor(Math.random() * enemyPool.length)];
      // Keep elites sparse until wave 2+
      if (this.waveCurrent === 1 && (type === 'fomo_beast' || type === 'group_chat_hydra')) {
        type = 'group_chat_gremlin';
      }

      const gfx = this.add.graphics().setDepth(4);
      this.spawnWarnings.push({
        gfx,
        x: fx,
        y: fy,
        timer: 0.95 + i * 0.14,
        enemyType: type,
      });
    }

    // Also notify player with wave announcement
    this.callbacks.onNotification({
      id: `wave-${this.waveCurrent}-${Date.now()}`,
      senderName: `Wave ${this.waveCurrent}/${this.waveTotal}`,
      senderTag: `W${this.waveCurrent}`,
      senderColor: '#E05336',
      senderIcon: 'zap',
      text: `Distractions entering from ${shuffled.length} campus streets!`,
      category: 'notification',
      timestamp: Date.now(),
    });
  }

  private updateSpawnWarnings(dt: number): void {
    for (let i = this.spawnWarnings.length - 1; i >= 0; i--) {
      const w = this.spawnWarnings[i];
      w.timer -= dt;
      w.gfx.clear();
      const pulse = 1 + Math.sin(this.simTime * 16) * 0.15;
      w.gfx.lineStyle(3, 0xd64550, 0.85);
      w.gfx.strokeCircle(w.x, w.y, 24 * pulse);
      w.gfx.fillStyle(0xd64550, 0.18);
      w.gfx.fillCircle(w.x, w.y, 22);

      if (w.timer <= 0) {
        w.gfx.destroy();
        this.spawnWarnings.splice(i, 1);
        this.spawnEnemy(w.enemyType, w.x, w.y, w.message);
      }
    }
  }

  private spawnEnemy(type: EnemyType, x: number, y: number, forcedMsg?: IncomingMessage): void {
    if (this.enemies.length >= MAX_ACTIVE_ENEMIES) return;
    const stats = ENEMY_STATS[type];
    let sx = Phaser.Math.Clamp(x, 100, WORLD_WIDTH - 100);
    let sy = Phaser.Math.Clamp(y, 100, WORLD_HEIGHT - 100);
    if (isPointBlocked(sx, sy, stats.radius * 0.8)) {
      const safe = SPAWN_ZONES.reduce((best, z) =>
        Math.hypot(z.x - sx, z.y - sy) < Math.hypot(best.x - sx, best.y - sy) ? z : best
      );
      sx = safe.x;
      sy = safe.y;
    }
    x = sx;
    y = sy;
    const id = `e-${++this.idCounter}`;
    const msg = forcedMsg || pickIncomingMessage(type, id);

    const sprite = this.add
      .sprite(x, y, `enemy_${type}`, '0')
      .setDisplaySize(stats.isElite ? 82 : 64, stats.isElite ? 82 : 64)
      .setDepth(y);
    const hpBarBg = this.add.rectangle(x, y - 40, 38, 5, 0x1b2230, 0.8).setDepth(2150);
    const hpBarFill = this.add.rectangle(x, y - 40, 36, 3.5, stats.isElite ? 0xf0a202 : 0xe85d3f, 1).setDepth(2151);

    // Compact comic incoming bubble above key enemies
    const bubbleText = this.add
      .text(x, y - 50, '', {
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#1B2230',
        backgroundColor: '#FFFDF6',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(2180)
      .setVisible(false);

    const e: EnemyEntity = {
      id,
      type,
      sprite,
      hpBarBg,
      hpBarFill,
      bubbleText,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: stats.hp,
      maxHp: stats.hp,
      speed: stats.speed * this.difficultyMod.enemySpeedScale,
      radius: stats.radius,
      contactDamage: stats.contactDamage,
      scoreValue: stats.score,
      isElite: Boolean(stats.isElite),
      attackCooldown: 1.2 + Math.random() * 1.4,
      chargeTimer: 0,
      chargeDirX: 0,
      chargeDirY: 0,
      hitFlashTimer: 0,
      knockVx: 0,
      knockVy: 0,
      slowTimer: 0,
      animTime: Math.random() * 4,
      frameIdx: 0,
      message: msg,
      bubbleTimer: Math.random() < 0.45 ? 3.2 : 0,
    };

    if (e.bubbleTimer > 0) {
      const snippet = msg.text.length > 26 ? msg.text.slice(0, 24) + '…' : msg.text;
      bubbleText.setText(`${msg.senderName}: "${snippet}"`).setVisible(true);
    }

    // Pop occasional incoming notification card to feed
    if (this.enemies.length % 2 === 0 || stats.isElite) {
      this.callbacks.onNotification(msg);
      AudioManager.playNotification();
    }

    this.enemies.push(e);
  }

  private updateEnemies(dt: number): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.animTime += dt;
      e.attackCooldown -= dt;
      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
        e.sprite.setTint(e.hitFlashTimer > 0 ? 0xffffff : 0xffffff);
        e.sprite.setAlpha(e.hitFlashTimer > 0 ? 0.55 : 1);
      } else {
        e.sprite.setAlpha(1);
      }

      // Check Time Bubble slow
      let slowMult = 1;
      for (const h of this.hazards) {
        if (h.kind === 'time_bubble' && Math.hypot(e.x - h.x, e.y - h.y) < h.radius) {
          slowMult = 0.42;
          break;
        }
      }

      const dx = this.playerX - e.x;
      const dy = this.playerY - e.y;
      const dist = Math.max(0.01, Math.hypot(dx, dy));
      const nx = dx / dist;
      const ny = dy / dist;

      // Distinct AI behaviors per distraction enemy type!
      if (e.type === 'ping_sprite') {
        // Fast darting zig-zag approach + tiny pop shot at medium range
        const zig = Math.sin(e.animTime * 8) * 0.55;
        e.vx = (nx - ny * zig) * e.speed * slowMult;
        e.vy = (ny + nx * zig) * e.speed * slowMult;
        if (e.attackCooldown <= 0 && dist < 340 && dist > 110) {
          e.attackCooldown = 3.0;
          this.fireEnemyProjectile(e.x, e.y, nx, ny, 240, 6, 0xe85d3f, e.id, e.type, false, e.message);
        }
      } else if (e.type === 'heartbound') {
        // Persistent hugging movement
        e.vx = nx * e.speed * slowMult;
        e.vy = ny * e.speed * slowMult;
      } else if (e.type === 'fomo_runner') {
        // Flanking arc + short burst charge!
        if (e.chargeTimer > 0) {
          e.chargeTimer -= dt;
          e.vx = e.chargeDirX * e.speed * 1.95 * slowMult;
          e.vy = e.chargeDirY * e.speed * 1.95 * slowMult;
        } else {
          const flank = dist > 160 ? 0.52 : 0;
          e.vx = (nx - ny * flank) * e.speed * slowMult;
          e.vy = (ny + nx * flank) * e.speed * slowMult;
          if (e.attackCooldown <= 0 && dist < 290) {
            e.attackCooldown = 3.2;
            e.chargeTimer = 0.36;
            e.chargeDirX = nx;
            e.chargeDirY = ny;
          }
        }
      } else if (e.type === 'scroll_slime') {
        // Slow lumbering advance + drops slowing reel-feed puddles!
        e.vx = nx * e.speed * slowMult;
        e.vy = ny * e.speed * slowMult;
        if (e.attackCooldown <= 0 && dist < 280) {
          e.attackCooldown = 4.5;
          this.spawnSlimePuddle(e.x, e.y, e.id, e.message);
        }
      } else if (e.type === 'group_chat_gremlin') {
        // Keeps slight distance, fires message bubbles & occasionally pings 1 sprite
        const pref = dist < 170 ? -0.4 : 0.7;
        e.vx = nx * e.speed * pref * slowMult;
        e.vy = ny * e.speed * pref * slowMult;
        if (e.attackCooldown <= 0 && dist < 390) {
          e.attackCooldown = 2.6;
          this.fireEnemyProjectile(e.x, e.y, nx, ny, 250, 8, 0x3b6fb6, e.id, e.type, false, e.message);
          if (this.enemies.length < 10 && Math.random() < 0.25) {
            this.spawnEnemy('ping_sprite', e.x + (Math.random() - 0.5) * 44, e.y + 24);
          }
        }
      } else if (e.type === 'fomo_beast') {
        e.vx = nx * e.speed * slowMult;
        e.vy = ny * e.speed * slowMult;
        if (e.attackCooldown <= 0 && dist < 280) {
          e.attackCooldown = 3.3;
          this.spawnBossDangerCircle(this.playerX, this.playerY, 72, 1.0, 14, 'FOMO Stampede', e.id, e.type, false, e.message);
        }
      } else if (e.type === 'group_chat_hydra') {
        e.vx = nx * e.speed * 0.65 * slowMult;
        e.vy = ny * e.speed * 0.65 * slowMult;
        if (e.attackCooldown <= 0 && dist < 430) {
          e.attackCooldown = 2.5;
          for (const spread of [-0.28, 0, 0.28]) {
            const a = Math.atan2(ny, nx) + spread;
            this.fireEnemyProjectile(e.x, e.y, Math.cos(a), Math.sin(a), 255, 10, 0x1f9d8f, e.id, e.type, false, e.message);
          }
        }
      }

      // Apply knockback decay
      e.vx += e.knockVx;
      e.vy += e.knockVy;
      e.knockVx *= Math.pow(0.05, dt);
      e.knockVy *= Math.pow(0.05, dt);

      const nxPos = e.x + e.vx * dt;
      if (!isPointBlocked(nxPos, e.y, e.radius * 0.7)) e.x = nxPos;
      const nyPos = e.y + e.vy * dt;
      if (!isPointBlocked(e.x, nyPos, e.radius * 0.7)) e.y = nyPos;

      // Animate crisp 10-frame cyclic sprite sheet with enemy-specific tempo
      const fps =
        e.type === 'ping_sprite' || e.type === 'fomo_runner'
          ? 14
          : e.type === 'scroll_slime' || e.type === 'fomo_beast'
            ? 8
            : 10;
      const newFrame = Math.floor(e.animTime * fps) % 10;
      if (newFrame !== e.frameIdx) {
        e.frameIdx = newFrame;
        e.sprite.setFrame(String(newFrame));
      }
      e.sprite.setPosition(e.x, e.y).setDepth(e.y);
      e.sprite.setFlipX(dx < -10);

      // HP bar
      const pct = Math.max(0, e.hp / e.maxHp);
      e.hpBarBg.setPosition(e.x, e.y - 36).setVisible(e.hp < e.maxHp);
      e.hpBarFill
        .setPosition(e.x - (1 - pct) * 18, e.y - 36)
        .setDisplaySize(36 * pct, 3.5)
        .setVisible(e.hp < e.maxHp);

      if (e.bubbleTimer > 0) {
        e.bubbleTimer -= dt;
        e.bubbleText.setPosition(e.x, e.y - 44);
        if (e.bubbleTimer <= 0) e.bubbleText.setVisible(false);
      }

      // Contact damage to player
      if (dist < e.radius + PLAYER_RADIUS - 2) {
        this.damagePlayer(e.contactDamage, e.id, e.type, false, e.message);
      }
    }
  }

  private damageEnemy(e: EnemyEntity, dmg: number, fromChain = false): void {
    e.hp -= dmg;
    e.hitFlashTimer = 0.1;
    AudioManager.playHit();
    this.spawnFloatingText(e.x, e.y - 26, `-${dmg.toFixed(dmg % 1 === 0 ? 0 : 1)}`, fromChain ? '#F0A202' : '#E05336');
    this.spawnBurst(e.x, e.y, 0xf4b942, 5);

    // Chain Pulse upgrade arcs to 1 nearby enemy!
    if (!fromChain && this.upgrade === 'chain_pulse') {
      let nearest: EnemyEntity | null = null;
      let bestD = 155;
      for (const other of this.enemies) {
        if (other === e) continue;
        const d = Math.hypot(other.x - e.x, other.y - e.y);
        if (d < bestD) {
          bestD = d;
          nearest = other;
        }
      }
      if (nearest) {
        this.drawChainArc(e.x, e.y, nearest.x, nearest.y);
        this.damageEnemy(nearest, 0.75, true);
      }
    }

    if (e.hp <= 0) {
      const idx = this.enemies.indexOf(e);
      if (idx !== -1) this.enemies.splice(idx, 1);
      e.sprite.destroy();
      e.hpBarBg.destroy();
      e.hpBarFill.destroy();
      e.bubbleText.destroy();

      this.enemiesDefeated += 1;
      this.combo += 1;
      this.comboTimer = 3.6;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.score += e.scoreValue + this.combo * 15;
      this.hitStopTimer = 0.022;
      AudioManager.playEnemyDefeat();
      this.spawnBurst(e.x, e.y, 0xe85d3f, 12);

      // Chance to drop Focus Spark / minor heal
      if (Math.random() < 0.28) {
        const drop: CollectibleKind =
          this.playerHealth < 55 && Math.random() < 0.45 ? 'health_pickup' : 'focus_spark';
        this.createCollectible(e.x, e.y, drop, false);
      }
    }
  }

  private startBossSequence(): void {
    if (!this.mission || this.boss) return;
    this.phase = 'boss';
    const stats = BOSS_STATS[this.mission.bossId];
    const id = `boss-${++this.idCounter}`;
    const thread =
      this.mission.bossId === 'cancelled_trip' && this.groupThreadForBoss?.theme === 'travel'
        ? this.groupThreadForBoss
        : BOSS_INTRO_THREADS[this.mission.bossId];

    // Spawn boss cleanly in front of player (safe distance)
    const loc = LOCATION_CENTERS[this.mission.bossLocation] || LOCATION_CENTERS.quad;
    let bx = this.mission.bossInterceptOnRoute ? Phaser.Math.Clamp(this.playerX - 240, 520, 1850) : loc.x;
    let by = this.mission.bossInterceptOnRoute ? this.playerY : loc.y - 60;
    if (Math.hypot(bx - this.playerX, by - this.playerY) < 180) bx += 220;
    bx = Phaser.Math.Clamp(bx, 180, WORLD_WIDTH - 180);
    by = Phaser.Math.Clamp(by, 420, WORLD_HEIGHT - 220);

    const canvas = document.createElement('canvas');
    canvas.width = 280;
    canvas.height = 280;
    const ctx = canvas.getContext('2d')!;
    if (this.textures.exists(BOSS_TEX_KEY)) this.textures.remove(BOSS_TEX_KEY);
    this.textures.addCanvas(BOSS_TEX_KEY, canvas);
    const image = this.add
      .image(bx, by, BOSS_TEX_KEY)
      .setDisplaySize(184, 184)
      .setDepth(by);

    const bossMsg = pickBossMessage(this.mission.bossId, id);
    this.boss = {
      id,
      bossId: this.mission.bossId,
      title: this.mission.bossTitle || stats.title,
      subtitle: this.mission.bossSubtitle || stats.subtitle,
      image,
      canvas,
      ctx,
      texKey: BOSS_TEX_KEY,
      x: bx,
      y: by,
      hp: stats.hp,
      maxHp: stats.hp,
      speed: stats.speed,
      radius: stats.radius,
      phase: 1,
      attackTimer: 2.0,
      attackCycle: 0,
      telegraph: 'none',
      telegraphTimer: 0,
      hitFlashTimer: 0,
      knockVx: 0,
      knockVy: 0,
      slowTimer: 0,
      message: bossMsg,
      clones: [],
    };

    this.bossIntroTimer = 3.2;
    this.shake(9, 0.35);
    AudioManager.playBossIntro();
    AudioManager.setMood('boss');
    this.callbacks.onBossIntro({
      title: this.boss.title,
      subtitle: this.boss.subtitle,
      thread,
    });
    this.callbacks.onNotification(bossMsg);
    this.emitHud();
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b) return;

    if (b.hitFlashTimer > 0) b.hitFlashTimer -= dt;
    if (b.telegraphTimer > 0) {
      b.telegraphTimer -= dt;
      if (b.telegraphTimer <= 0) b.telegraph = 'none';
    }

    // Phase 2 shift at 50% HP
    if (b.phase === 1 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      this.shake(8, 0.28);
      this.spawnFloatingText(b.x, b.y - 78, 'PHASE 2!', '#C93A46');
      this.callbacks.onNotification(pickBossMessage(b.bossId, b.id));
    }

    // Check Time Bubble slow
    let slowMult = 1;
    for (const h of this.hazards) {
      if (h.kind === 'time_bubble' && Math.hypot(b.x - h.x, b.y - h.y) < h.radius) {
        slowMult = 0.52;
        break;
      }
    }

    const dx = this.playerX - b.x;
    const dy = this.playerY - b.y;
    const dist = Math.max(0.01, Math.hypot(dx, dy));
    const nx = dx / dist;
    const ny = dy / dist;

    // Gentle menacing movement keeping arena readable
    if (this.bossIntroTimer <= 0.6) {
      const moveFactor = dist < 130 ? -0.35 : 0.9;
      const nextX = b.x + nx * b.speed * moveFactor * slowMult * dt;
      const nextY = b.y + ny * b.speed * moveFactor * slowMult * dt;
      if (!isPointBlocked(nextX, b.y, b.radius * 0.7)) b.x = nextX;
      if (!isPointBlocked(b.x, nextY, b.radius * 0.7)) b.y = nextY;

      b.attackTimer -= dt * (b.phase >= 2 ? 1.25 : 1);
      if (b.attackTimer <= 0) {
        this.executeBossAttack(b, nx, ny);
      }
    }

    // Render live animated CanvasTexture for Boss
    drawBossFrame(
      b.ctx,
      b.canvas.width,
      b.bossId,
      this.simTime,
      b.phase,
      b.telegraph,
      b.hitFlashTimer > 0,
      false
    );
    (this.textures.get(b.texKey) as Phaser.Textures.CanvasTexture).refresh();
    b.image.setPosition(b.x, b.y).setDepth(b.y);

    // Update "Maybe! Maybe!" clones for The Cancelled Trip!
    for (let i = b.clones.length - 1; i >= 0; i--) {
      const cl = b.clones[i];
      cl.life -= dt;
      cl.angle += dt * 1.4;
      cl.x = b.x + Math.cos(cl.angle) * 145;
      cl.y = b.y + Math.sin(cl.angle) * 75;
      cl.image.setPosition(cl.x, cl.y).setDepth(cl.y).setAlpha(0.58 + Math.sin(this.simTime * 10) * 0.14);
      if (cl.life <= 0) {
        cl.image.destroy();
        b.clones.splice(i, 1);
      }
    }

    // Contact damage
    if (dist < b.radius + PLAYER_RADIUS - 4) {
      this.damagePlayer(14, b.id, b.bossId, true, b.message);
    }
  }

  private executeBossAttack(b: BossEntity, nx: number, ny: number): void {
    const cycle = b.attackCycle++;
    const freshMsg = pickBossMessage(b.bossId, b.id);
    b.message = freshMsg;
    AudioManager.playBossAttack();

    if (b.bossId === 'cancelled_trip') {
      // ALL 5 SIGNATURE ATTACKS of The Cancelled Trip!
      const move = cycle % 5;
      if (move === 0) {
        // Attack 1 — Last-Minute Change (lane sweep warning)
        b.telegraph = 'barrage';
        b.telegraphTimer = 1.0;
        b.attackTimer = 2.6;
        this.callbacks.onNotification({ ...freshMsg, text: 'Wait — dates changed again! Move!' });
        this.spawnBossDangerCircle(this.playerX, this.playerY, 96, 1.15, 16, 'Last-Minute Change', b.id, b.bossId, true, freshMsg);
      } else if (move === 1) {
        // Attack 2 — Maybe! Maybe! (creates temporary translucent clones!)
        b.telegraph = 'clone';
        b.telegraphTimer = 1.0;
        b.attackTimer = 3.2;
        this.spawnCancelledTripClones(b);
        this.callbacks.onNotification({ ...freshMsg, text: "Maybe! Maybe! We'll confirm tomorrow!" });
      } else if (move === 2) {
        // Attack 3 — Booking Pending (3 falling danger zones!)
        b.telegraph = 'barrage';
        b.telegraphTimer = 1.1;
        b.attackTimer = 2.8;
        for (let i = 0; i < 3; i++) {
          const tx = this.playerX + (Math.random() - 0.5) * 240;
          const ty = this.playerY + (Math.random() - 0.5) * 180;
          this.spawnBossDangerCircle(tx, ty, 68, 1.2 + i * 0.25, 14, 'Booking Pending Zone', b.id, b.bossId, true, freshMsg);
        }
      } else if (move === 3) {
        // Attack 4 — Everyone Cancelled (large ring slam!)
        b.telegraph = 'slam';
        b.telegraphTimer = 1.25;
        b.attackTimer = 3.2;
        this.spawnBossDangerCircle(b.x, b.y, 175, 1.3, 20, 'Everyone Cancelled Blast', b.id, b.bossId, true, freshMsg);
        this.callbacks.onNotification({ ...freshMsg, text: 'Everyone cancelled!! Run out of the zone!' });
      } else {
        // Attack 5 — Itinerary Chaos (summons gremlins + FOMO!)
        b.telegraph = 'summon';
        b.telegraphTimer = 0.9;
        b.attackTimer = 3.0;
        this.spawnEnemy('group_chat_gremlin', b.x - 85, b.y + 35);
        this.spawnEnemy('fomo_runner', b.x + 85, b.y + 35);
      }
      return;
    }

    if (b.bossId === 'ping_swarm_captain') {
      b.attackTimer = 2.4;
      if (cycle % 2 === 0) {
        b.telegraph = 'barrage';
        b.telegraphTimer = 0.7;
        for (let i = -2; i <= 2; i++) {
          const a = Math.atan2(ny, nx) + i * 0.22;
          this.fireEnemyProjectile(b.x, b.y, Math.cos(a), Math.sin(a), 265, 10, 0xf0a202, b.id, b.bossId, true, freshMsg);
        }
      } else {
        b.telegraph = 'summon';
        b.telegraphTimer = 0.8;
        this.spawnEnemy('ping_sprite', b.x - 65, b.y + 20);
        this.spawnEnemy('ping_sprite', b.x + 65, b.y + 20);
      }
    } else if (b.bossId === 'scroll_slime_king') {
      b.attackTimer = 2.5;
      if (cycle % 2 === 0) {
        this.spawnSlimePuddle(this.playerX, this.playerY, b.id, freshMsg);
        this.spawnBossDangerCircle(this.playerX, this.playerY, 85, 1.1, 14, 'Infinite Scroll Trap', b.id, b.bossId, true, freshMsg);
      } else {
        this.spawnEnemy('scroll_slime', b.x + 70, b.y + 25);
        for (const sp of [-0.3, 0, 0.3]) {
          const a = Math.atan2(ny, nx) + sp;
          this.fireEnemyProjectile(b.x, b.y, Math.cos(a), Math.sin(a), 240, 10, 0x7c5ce0, b.id, b.bossId, true, freshMsg);
        }
      }
    } else if (b.bossId === 'group_chat_hydra_boss') {
      b.attackTimer = 2.3;
      if (cycle % 3 === 0) {
        this.spawnEnemy('group_chat_gremlin', b.x - 75, b.y + 30);
        this.spawnEnemy('group_chat_gremlin', b.x + 75, b.y + 30);
      } else {
        b.telegraph = 'barrage';
        b.telegraphTimer = 0.8;
        const count = b.phase >= 2 ? 7 : 5;
        for (let i = 0; i < count; i++) {
          const a = Math.atan2(ny, nx) + ((i - (count - 1) / 2) * 0.24);
          this.fireEnemyProjectile(b.x, b.y, Math.cos(a), Math.sin(a), 275, 11, 0x3b6fb6, b.id, b.bossId, true, freshMsg);
        }
      }
    } else {
      // === FINAL BOSS: THE NOTIFICATION OVERLORD ===
      const move = cycle % 4;
      b.attackTimer = b.phase >= 2 ? 2.0 : 2.5;
      if (move === 0) {
        // Notification Storm (radial ring!)
        b.telegraph = 'barrage';
        b.telegraphTimer = 0.8;
        const n = b.phase >= 2 ? 12 : 8;
        for (let i = 0; i < n; i++) {
          const a = (i * Math.PI * 2) / n + this.simTime;
          this.fireEnemyProjectile(b.x, b.y, Math.cos(a), Math.sin(a), 260, 11, 0xd64550, b.id, b.bossId, true, freshMsg);
        }
      } else if (move === 1) {
        // Large Area Warning Attack
        b.telegraph = 'slam';
        b.telegraphTimer = 1.2;
        for (let i = 0; i < 3; i++) {
          this.spawnBossDangerCircle(
            this.playerX + (Math.random() - 0.5) * 260,
            this.playerY + (Math.random() - 0.5) * 180,
            82,
            1.15 + i * 0.2,
            18,
            'Notification Storm Blast',
            b.id,
            b.bossId,
            true,
            freshMsg
          );
        }
      } else if (move === 2) {
        // Summon Distraction Army
        b.telegraph = 'summon';
        b.telegraphTimer = 0.9;
        this.spawnEnemy('ping_sprite', b.x - 80, b.y + 30);
        this.spawnEnemy('fomo_runner', b.x + 80, b.y + 30);
      } else {
        // Aimed Multi-directional Message Barrage
        b.telegraph = 'barrage';
        b.telegraphTimer = 0.7;
        for (let i = -3; i <= 3; i++) {
          const a = Math.atan2(ny, nx) + i * 0.16;
          this.fireEnemyProjectile(b.x, b.y, Math.cos(a), Math.sin(a), 310, 11, 0xf0a202, b.id, b.bossId, true, freshMsg);
        }
      }
    }
  }

  private spawnCancelledTripClones(b: BossEntity): void {
    for (const c of b.clones) c.image.destroy();
    b.clones = [];
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI;
      const img = this.add
        .image(b.x + Math.cos(a) * 140, b.y + Math.sin(a) * 70, b.texKey)
        .setDisplaySize(134, 134)
        .setAlpha(0.6)
        .setTint(0x9be7e0);
      b.clones.push({ image: img, x: img.x, y: img.y, life: 4.5, angle: a });
    }
  }

  private damageBoss(dmg: number): void {
    const b = this.boss;
    if (!b || this.bossIntroTimer > 1.8) return;
    b.hp -= dmg;
    b.hitFlashTimer = 0.09;
    AudioManager.playHit();
    this.spawnFloatingText(b.x + (Math.random() - 0.5) * 36, b.y - 68, `-${dmg.toFixed(dmg % 1 === 0 ? 0 : 1)}`, '#C93A46');
    this.spawnBurst(b.x, b.y, 0xf4b942, 6);

    if (b.hp <= 0) {
      const defeatedTitle = b.title;
      const stats = BOSS_STATS[b.bossId];
      this.score += stats.score;
      this.bossDefeatedFlag = true;
      this.spawnBurst(b.x, b.y, 0xf4b942, 28);
      this.spawnBurst(b.x, b.y, 0xe85d3f, 20);
      this.shake(12, 0.45);
      AudioManager.playBossDefeat();

      for (const c of b.clones) c.image.destroy();
      b.image.destroy();
      if (this.textures.exists(b.texKey)) this.textures.remove(b.texKey);
      this.boss = null;

      // Clear remaining hazards, projectiles, minions & spawn warnings cleanly
      for (const h of this.hazards) h.gfx.destroy();
      this.hazards = [];
      for (const p of this.projectiles) p.gfx.destroy();
      this.projectiles = [];
      for (const w of this.spawnWarnings) w.gfx.destroy();
      this.spawnWarnings = [];
      for (const e of this.enemies) {
        e.sprite.destroy();
        e.hpBarBg.destroy();
        e.hpBarFill.destroy();
        e.bubbleText.destroy();
      }
      this.enemies = [];

      // Victory!
      this.phase = 'victory';
      this.ended = true;
      this.endAnimTimer = 0;
      AudioManager.setMood('victory');
      const result: LevelResult = {
        levelNumber: this.mission!.levelNumber,
        levelTitle: this.mission!.title,
        completionTimeSec: Math.round(this.elapsedSec),
        enemiesDefeated: this.enemiesDefeated,
        collectiblesGathered: this.collectiblesGathered,
        collectiblesRequired: this.mission!.requiredCollectibles,
        bossDefeated: defeatedTitle,
        score: this.score,
        maxCombo: this.maxCombo,
        damageTaken: this.damageTaken,
        focusSparks: this.focusSparks,
        newlyUnlockedAbility: this.mission!.unlocksAbilityOnComplete,
        campaignFinished: this.mission!.levelNumber === 5,
      };
      this.emitHud();
      this.callbacks.onLevelComplete(result);
    }
  }

  private fireEnemyProjectile(
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    speed: number,
    damage: number,
    color: number,
    attackerId: string,
    attackerType: EnemyType | BossId,
    isBoss: boolean,
    message: IncomingMessage
  ): void {
    const gfx = this.add.graphics().setDepth(2120);
    const angle = Math.atan2(dirY, dirX);
    gfx.lineStyle(2.0, 0x181e2b, 1);

    if (attackerType === 'cancelled_trip') {
      // Flying perforated boarding-pass ticket blade!
      gfx.fillStyle(0xfaf3e3, 1);
      gfx.fillRoundedRect(-15, -8, 30, 16, 3);
      gfx.strokeRoundedRect(-15, -8, 30, 16, 3);
      gfx.fillStyle(0x1f9d8f, 1);
      gfx.fillRect(-13, -6, 10, 12);
      gfx.fillStyle(0xe85d3f, 1);
      gfx.fillRect(1, -4, 10, 3);
      gfx.fillRect(1, 2, 7, 3);
    } else if (attackerType === 'notification_overlord' || attackerType === 'ping_swarm_captain') {
      // Razor sweeping crimson/gold notification panel blade!
      gfx.fillStyle(color, 1);
      gfx.beginPath();
      gfx.moveTo(16, 0);
      gfx.lineTo(-4, -10);
      gfx.lineTo(-14, -7);
      gfx.lineTo(-14, 7);
      gfx.lineTo(-4, 10);
      gfx.closePath();
      gfx.fillPath();
      gfx.strokePath();
      gfx.fillStyle(0xfffdf8, 0.92);
      gfx.fillRect(-9, -3, 12, 6);
    } else if (attackerType === 'group_chat_gremlin' || attackerType === 'group_chat_hydra' || attackerType === 'group_chat_hydra_boss') {
      // Spinning mini message-bubble card!
      gfx.fillStyle(color, 1);
      gfx.fillRoundedRect(-12, -8, 24, 16, 5);
      gfx.strokeRoundedRect(-12, -8, 24, 16, 5);
      gfx.fillStyle(0xffffff, 0.9);
      gfx.fillRect(-7, -3.5, 14, 2.5);
      gfx.fillRect(-7, 1.5, 9, 2.5);
    } else if (attackerType === 'scroll_slime' || attackerType === 'scroll_slime_king') {
      // Elongated reel-ribbon strip!
      gfx.fillStyle(color, 1);
      gfx.fillRoundedRect(-14, -6, 28, 12, 6);
      gfx.strokeRoundedRect(-14, -6, 28, 12, 6);
      gfx.fillStyle(0x43e0c6, 0.95);
      gfx.fillTriangle(-3, -3.5, -3, 3.5, 5, 0);
    } else {
      // Ping Sprite / Heartbound directional alert chevron dart!
      gfx.fillStyle(color, 1);
      gfx.beginPath();
      gfx.moveTo(12, 0);
      gfx.lineTo(-9, -8);
      gfx.lineTo(-4, 0);
      gfx.lineTo(-9, 8);
      gfx.closePath();
      gfx.fillPath();
      gfx.strokePath();
      gfx.fillStyle(0xfffdf8, 0.85);
      gfx.fillRect(-2, -1.8, 7, 3.6);
    }

    gfx.setRotation(angle);
    gfx.setPosition(x, y);

    this.projectiles.push({
      gfx,
      x,
      y,
      vx: dirX * speed,
      vy: dirY * speed,
      radius: isBoss ? 12 : 9,
      fromPlayer: false,
      damage,
      life: 3.2,
      color,
      attackerId,
      attackerType,
      isBoss,
      message,
    });
  }

  private spawnSlimePuddle(x: number, y: number, attackerId: string, message: IncomingMessage): void {
    const gfx = this.add.graphics().setDepth(2);
    this.hazards.push({
      gfx,
      x,
      y,
      radius: 56,
      kind: 'slime_slow',
      timer: 5.2,
      maxTimer: 5.2,
      triggered: true,
      damage: 0,
      label: 'Scroll Slime Feed Zone',
      attackerId,
      attackerType: 'scroll_slime',
      isBoss: false,
      message,
    });
  }

  private spawnBossDangerCircle(
    x: number,
    y: number,
    radius: number,
    delay: number,
    damage: number,
    label: string,
    attackerId: string,
    attackerType: EnemyType | BossId,
    isBoss: boolean,
    message: IncomingMessage
  ): void {
    const gfx = this.add.graphics().setDepth(3);
    this.hazards.push({
      gfx,
      x: Phaser.Math.Clamp(x, 120, WORLD_WIDTH - 120),
      y: Phaser.Math.Clamp(y, 350, WORLD_HEIGHT - 160),
      radius,
      kind: 'boss_blast',
      timer: delay,
      maxTimer: delay,
      triggered: false,
      damage,
      label,
      attackerId,
      attackerType,
      isBoss,
      message,
    });
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.gfx.setPosition(p.x, p.y);

      if (p.life <= 0 || isPointBlocked(p.x, p.y, 4)) {
        this.spawnBurst(p.x, p.y, p.color, 3);
        p.gfx.destroy();
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromPlayer) {
        let hit = false;
        for (const e of this.enemies) {
          if (Math.hypot(p.x - e.x, p.y - e.y) < e.radius + p.radius + 4) {
            e.knockVx = (p.vx / 560) * 180;
            e.knockVy = (p.vy / 560) * 180;
            this.damageEnemy(e, p.damage);
            hit = true;
            break;
          }
        }
        if (!hit && this.boss && Math.hypot(p.x - this.boss.x, p.y - this.boss.y) < this.boss.radius + p.radius) {
          this.damageBoss(p.damage);
          hit = true;
        }
        if (hit) {
          p.gfx.destroy();
          this.projectiles.splice(i, 1);
        }
      } else {
        // Enemy projectile vs Player
        if (Math.hypot(p.x - this.playerX, p.y - (this.playerY - 18)) < PLAYER_RADIUS + p.radius) {
          if (this.upgrade === 'reflection_shield' && (this.shieldActiveTimer > 0 || this.playerShield > 0) && !p.reflected) {
            // Reflect projectile straight back!
            p.fromPlayer = true;
            p.reflected = true;
            p.vx = -p.vx * 1.4;
            p.vy = -p.vy * 1.4;
            p.damage = 2;
            this.spawnFloatingText(this.playerX, this.playerY - 58, 'REFLECT!', '#1F7A8C');
            AudioManager.playShield();
            continue;
          }
          this.damagePlayer(p.damage, p.attackerId, p.attackerType, p.isBoss, p.message);
          p.gfx.destroy();
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private updateHazards(dt: number): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.timer -= dt;
      h.gfx.clear();

      if (h.kind === 'slime_slow') {
        const a = Math.min(0.45, h.timer * 0.25);
        h.gfx.fillStyle(0x7c5ce0, a);
        h.gfx.fillCircle(h.x, h.y, h.radius);
        h.gfx.lineStyle(2.5, 0x4c30a3, a + 0.2);
        h.gfx.strokeCircle(h.x, h.y, h.radius);
      } else if (h.kind === 'time_bubble') {
        const a = Math.min(0.32, h.timer * 0.2);
        h.gfx.fillStyle(0x3fd8c9, a * 0.55);
        h.gfx.fillCircle(h.x, h.y, h.radius);
        h.gfx.lineStyle(3.5, 0x1f7a8c, a + 0.5);
        h.gfx.strokeCircle(h.x, h.y, h.radius);
        h.gfx.lineStyle(1.6, 0x9ef7ee, a + 0.25);
        h.gfx.strokeCircle(h.x, h.y, h.radius * 0.86);
        // Subtle sweeping clock hand & cardinal ticks
        for (let k = 0; k < 4; k++) {
          const ka = (k * Math.PI) / 2;
          h.gfx.lineBetween(
            h.x + Math.cos(ka) * (h.radius - 14),
            h.y + Math.sin(ka) * (h.radius - 14),
            h.x + Math.cos(ka) * h.radius,
            h.y + Math.sin(ka) * h.radius
          );
        }
        const handA = this.simTime * 1.6;
        h.gfx.lineStyle(2.5, 0xffffff, a + 0.2);
        h.gfx.lineBetween(h.x, h.y, h.x + Math.cos(handA) * (h.radius * 0.45), h.y + Math.sin(handA) * (h.radius * 0.45));
      } else if (h.kind === 'boss_blast') {
        const prog = 1 - Math.max(0, h.timer / h.maxTimer);
        h.gfx.fillStyle(0xd64550, 0.14 + prog * 0.25);
        h.gfx.fillCircle(h.x, h.y, h.radius * prog);
        h.gfx.lineStyle(3.5, 0xd64550, 0.9);
        h.gfx.strokeCircle(h.x, h.y, h.radius);

        if (h.timer <= 0 && !h.triggered) {
          h.triggered = true;
          this.shake(7, 0.18);
          this.spawnBurst(h.x, h.y, 0xd64550, 14);
          if (Math.hypot(this.playerX - h.x, this.playerY - h.y) < h.radius) {
            this.damagePlayer(h.damage, h.attackerId, 'hazard', h.isBoss, h.message, h.label);
          }
        }
      }

      if (h.timer <= 0) {
        h.gfx.destroy();
        this.hazards.splice(i, 1);
      }
    }
  }

  private damagePlayer(
    amount: number,
    attackerId: string,
    attackerType: EnemyType | BossId | 'hazard',
    isBoss: boolean,
    message?: IncomingMessage,
    hazardLabel?: string
  ): void {
    if (this.invulnTimer > 0 || this.ended) return;

    let remaining = amount;
    if (this.playerShield > 0) {
      const absorbed = Math.min(this.playerShield, remaining);
      this.playerShield -= absorbed;
      remaining -= absorbed;
      AudioManager.playShield();
      this.spawnFloatingText(this.playerX, this.playerY - 60, `BLOCKED ${absorbed}`, '#1F7A8C');
    }

    if (remaining > 0) {
      this.playerHealth = Math.max(0, this.playerHealth - remaining);
      this.damageTaken += remaining;
      this.combo = 0;
      this.hitFlashTimer = 0.22;
      this.invulnTimer = 1.1;
      this.triggerOneShot('hit', 0.25);
      this.shake(6, 0.16);
      AudioManager.playPlayerHurt();
      this.spawnFloatingText(this.playerX, this.playerY - 56, `-${remaining}`, '#C93A46');
    }

    const isLethal = this.playerHealth <= 0;
    this.combatTracker.recordDamage({
      attackerId,
      attackerType,
      isBoss,
      amount: remaining,
      message,
      hazardLabel,
      isLethal,
    });

    if (isLethal) {
      this.phase = 'defeat';
      this.ended = true;
      this.endAnimTimer = 0;
      AudioManager.setMood('defeat');
      const report = this.combatTracker.buildDefeatReport({
        levelNumber: this.mission?.levelNumber || 1,
        levelTitle: this.mission?.title || 'Campus Mission',
        enemiesDefeated: this.enemiesDefeated,
        collectiblesGathered: this.collectiblesGathered,
        collectiblesRequired: this.mission?.requiredCollectibles || 3,
        waveReached: this.waveCurrent,
        totalWaves: this.waveTotal,
        timeSurvivedSec: Math.round(this.elapsedSec),
        score: this.score,
      });
      this.emitHud();
      this.callbacks.onDefeat(report);
    }
  }

  private renderDeliveryMarker(): void {
    this.deliveryMarkerGfx.clear();
    if (!this.mission || this.phase !== 'deliver') {
      this.deliveryLabel.setVisible(false);
      return;
    }
    const ds = DELIVERY_SPOTS[this.mission.deliveryLocation];
    const pulse = 1 + Math.sin(this.simTime * 5) * 0.12;
    this.deliveryMarkerGfx.fillStyle(0xf4b942, 0.24);
    this.deliveryMarkerGfx.fillCircle(ds.x, ds.y, 48 * pulse);
    this.deliveryMarkerGfx.lineStyle(3.5, 0xf0a202, 0.95);
    this.deliveryMarkerGfx.strokeCircle(ds.x, ds.y, 44 * pulse);
    this.deliveryLabel
      .setPosition(ds.x, ds.y - 52)
      .setText(`SUBMIT HERE [E] • ${ds.label}`)
      .setVisible(true);
  }

  private drawChainArc(x1: number, y1: number, x2: number, y2: number): void {
    this.spawnBurst((x1 + x2) / 2, (y1 + y2) / 2, 0xf4b942, 4);
    this.fxGfx.lineStyle(3, 0xf7c948, 0.9);
    this.fxGfx.lineBetween(x1, y1, x2, y2);
  }

  private spawnRingEffect(x: number, y: number, radius: number, color: number): void {
    // Crisp expanding translucent shockwave ring + radiating energy sparks
    this.pulseRings.push({
      x,
      y,
      maxRadius: radius,
      life: 0.34,
      maxLife: 0.34,
      color,
    });
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI * 2) / 18;
      this.particles.push({
        x: x + Math.cos(a) * 18,
        y: y + Math.sin(a) * 18,
        vx: Math.cos(a) * radius * 2.5,
        vy: Math.sin(a) * radius * 2.5,
        life: 0.28,
        maxLife: 0.28,
        color,
        size: 5,
      });
    }
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.28 + Math.random() * 0.2,
        maxLife: 0.45,
        color,
        size: 3.5 + Math.random() * 3,
      });
    }
  }

  private updateParticles(dt: number): void {
    this.fxGfx.clear();
    // Draw expanding shockwave rings first
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      const rg = this.pulseRings[i];
      rg.life -= dt;
      if (rg.life <= 0) {
        this.pulseRings.splice(i, 1);
        continue;
      }
      const p = 1 - rg.life / rg.maxLife;
      const eased = 1 - Math.pow(1 - p, 2);
      const alpha = (1 - p) * 0.85;
      this.fxGfx.lineStyle(5 * (1 - p) + 1.5, rg.color, alpha);
      this.fxGfx.strokeCircle(rg.x, rg.y, 18 + (rg.maxRadius - 18) * eased);
      this.fxGfx.fillStyle(rg.color, alpha * 0.14);
      this.fxGfx.fillCircle(rg.x, rg.y, 18 + (rg.maxRadius - 18) * eased);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.pow(0.15, dt);
      pt.vy *= Math.pow(0.15, dt);
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      const a = Math.max(0, pt.life / pt.maxLife);
      this.fxGfx.fillStyle(pt.color, a);
      this.fxGfx.fillCircle(pt.x, pt.y, pt.size * a + 1);
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string): void {
    const t = this.add
      .text(x, y, msg, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#FFFDF8',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(2400);
    this.floatingTexts.push({ text: t, vy: -44, life: 0.72, maxLife: 0.72 });
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.text.y += ft.vy * dt;
      ft.text.setAlpha(Math.max(0, ft.life / ft.maxLife));
      if (ft.life <= 0) {
        ft.text.destroy();
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private shake(power: number, duration: number): void {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private emitHud(): void {
    const m = this.mission;
    const loc = getLocationAt(this.playerX, this.playerY);
    const route = getRouteAt(this.playerX, this.playerY);

    let objectiveText = 'Explore campus';
    if (m) {
      if (this.phase === 'boss' && this.boss) objectiveText = `Defeat ${this.boss.title}`;
      else if (this.phase === 'deliver')
        objectiveText = `Deliver to ${DELIVERY_SPOTS[m.deliveryLocation].label}`;
      else if (this.collectiblesGathered < m.requiredCollectibles)
        objectiveText = `Collect ${m.collectibleLabel} (${this.collectiblesGathered}/${m.requiredCollectibles})`;
      else objectiveText = `Survive Wave ${this.waveCurrent}/${this.waveTotal}`;
    }

    let interactPrompt: string | null = null;
    if (m && this.phase === 'deliver') {
      const ds = DELIVERY_SPOTS[m.deliveryLocation];
      if (Math.hypot(this.playerX - ds.x, this.playerY - ds.y) < 110) {
        interactPrompt = `Press E to submit at ${ds.label}`;
      }
    }

    const abilitiesOrder: AbilityId[] = [
      'focus_bolt',
      'quick_dash',
      'focus_pulse',
      'mute_shield',
      'time_bubble',
      'flow_state',
    ];

    this.callbacks.onHudUpdate({
      levelNumber: m?.levelNumber || 1,
      levelTitle: m?.title || 'Campus',
      phase: this.phase,
      objectiveText,
      collectiblesGathered: this.collectiblesGathered,
      collectiblesRequired: m?.requiredCollectibles || 3,
      collectibleLabel: m?.collectibleLabel || 'Items',
      waveCurrent: this.waveCurrent,
      waveTotal: this.waveTotal,
      enemiesAlive: this.enemies.length,
      health: Math.ceil(this.playerHealth),
      maxHealth: this.playerMaxHealth,
      shield: Math.ceil(this.playerShield),
      maxShield: this.playerMaxShield,
      combo: this.combo,
      maxCombo: this.maxCombo,
      score: this.score,
      focusSparks: this.focusSparks,
      speedBoostActive: this.speedBoostTimer > 0,
      flowStateActive: this.flowStateTimer > 0,
      equippedSpecial: this.activeSpecial,
      abilities: abilitiesOrder.map((id) => ({
        id,
        name: ABILITY_META[id].name,
        keyBind: ABILITY_META[id].keyBind,
        description: ABILITY_META[id].description,
        unlocked: this.unlockedAbilities.has(id),
        cooldownMs: ABILITY_META[id].cooldownMs,
        remainingMs: Math.round(this.cooldowns[id]),
        activeMs:
          id === 'mute_shield'
            ? Math.round(this.shieldActiveTimer * 1000)
            : id === 'flow_state'
              ? Math.round(this.flowStateTimer * 1000)
              : 0,
      })),
      boss: this.boss
        ? {
            id: this.boss.bossId,
            title: this.boss.title,
            subtitle: this.boss.subtitle,
            hp: Math.max(0, Math.ceil(this.boss.hp)),
            maxHp: this.boss.maxHp,
            phase: this.boss.phase,
          }
        : null,
      timeOfDay: this.timeOfDay,
      activeRoute: route,
      currentLocation: loc.label,
      aiSource: this.aiSource,
      paused: this.paused,
      muted: false,
      elapsedSec: Math.round(this.elapsedSec),
      enemiesDefeated: this.enemiesDefeated,
      interactPrompt,
    });

    // Determine primary objective waypoint for Minimap
    let objX: number | null = null;
    let objY: number | null = null;
    let objType: MinimapSnapshot['objectiveType'] = 'none';
    if (this.boss) {
      objX = this.boss.x;
      objY = this.boss.y;
      objType = 'boss';
    } else if (m && this.phase === 'deliver') {
      const ds = DELIVERY_SPOTS[m.deliveryLocation];
      objX = ds.x;
      objY = ds.y;
      objType = 'delivery';
    } else {
      const missionItem = this.collectibles.find((c) => c.isMission);
      if (missionItem) {
        objX = missionItem.x;
        objY = missionItem.y;
        objType = 'collectible';
      }
    }

    this.callbacks.onMinimapUpdate({
      worldWidth: WORLD_WIDTH,
      worldHeight: WORLD_HEIGHT,
      playerX: this.playerX,
      playerY: this.playerY,
      playerAngle: this.playerFacing,
      objectiveX: objX,
      objectiveY: objY,
      objectiveType: objType,
      collectibles: this.collectibles.map((c) => ({ x: c.x, y: c.y, kind: c.kind })),
      enemies: [
        ...this.enemies.map((e) => ({ x: e.x, y: e.y, isBoss: false, isElite: e.isElite })),
        ...(this.boss ? [{ x: this.boss.x, y: this.boss.y, isBoss: true, isElite: false }] : []),
      ],
      hazardZones: this.hazards
        .filter((h) => h.kind !== 'time_bubble')
        .map((h) => ({ x: h.x, y: h.y, radius: h.radius })),
      spawnWarnings: this.spawnWarnings.map((w) => ({ x: w.x, y: w.y })),
    });
  }
}

// Keep unused import check satisfied
export { ENEMY_DISPLAY_NAMES };
