import { useCallback, useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { getMissionByLevel } from './data/campaign';
import { setLiveIncomingMessages } from './data/messages';
import { CampusScene } from './game/scenes/CampusScene';
import { AudioManager } from './systems/AudioManager';
import {
  checkGeminiStatus,
  requestEncounterAdjustment,
  requestGroupChatEvent,
  requestIncomingMessages,
  requestLevelInsight,
  requestMissionAdaptation,
} from './systems/GeminiClient';
import { loadSave, persistSave, resetSaveData, updateSaveSettings } from './systems/SaveSystem';
import type {
  AbilityId,
  AudioSettings,
  CharacterId,
  DefeatReport,
  EnvironmentPref,
  GroupChatThread,
  HudSnapshot,
  IncomingMessage,
  LevelResult,
  MinimapSnapshot,
  SaveData,
  UiTheme,
  UpgradeId,
} from './types/game';
import { MainMenu } from './components/MainMenu';
import { CharacterSelect } from './components/CharacterSelect';
import { Hud } from './components/Hud';
import { NotificationFeed } from './components/NotificationFeed';
import { BossIntroOverlay } from './components/BossIntroOverlay';
import { PauseMenu } from './components/PauseMenu';
import { SettingsModal } from './components/SettingsModal';
import { ControlsModal } from './components/ControlsModal';
import { CreditsModal } from './components/CreditsModal';
import { UpgradeModal } from './components/UpgradeModal';
import { LevelCompleteModal } from './components/LevelCompleteModal';
import { DefeatModal } from './components/DefeatModal';

type ScreenMode = 'menu' | 'playing';
type ModalKind = 'none' | 'characters' | 'settings' | 'controls' | 'credits' | 'upgrade';

export function App() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<CampusScene | null>(null);
  const notifTimersRef = useRef<number[]>([]);
  const bossIntroTimerRef = useRef<number | null>(null);

  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<ScreenMode>('menu');
  const [modal, setModal] = useState<ModalKind>('none');
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [minimap, setMinimap] = useState<MinimapSnapshot | null>(null);
  const [notifications, setNotifications] = useState<IncomingMessage[]>([]);
  const [bossIntro, setBossIntro] = useState<{
    title: string;
    subtitle: string;
    thread: GroupChatThread;
  } | null>(null);
  const [defeatReport, setDefeatReport] = useState<DefeatReport | null>(null);
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const [pendingNextLevel, setPendingNextLevel] = useState<number | null>(null);

  const saveRef = useRef(save);
  saveRef.current = save;

  // Apply UI Theme & reduced motion globally on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-ui-theme', save.uiTheme);
    document.documentElement.classList.toggle('reduced-motion', save.reducedMotion);
    AudioManager.configure(save.audio);
  }, [save.uiTheme, save.reducedMotion, save.audio]);

  // Check server-side Gemini configuration (never exposes API key!)
  useEffect(() => {
    checkGeminiStatus()
      .then((s) => setGeminiConfigured(s.configured))
      .catch(() => setGeminiConfigured(false));
  }, []);

  const pushNotification = useCallback((msg: IncomingMessage) => {
    setNotifications((prev) => [msg, ...prev].slice(0, 3));
    const timer = window.setTimeout(() => {
      setNotifications((prev) => prev.filter((item) => item.id !== msg.id));
    }, 4600);
    notifTimersRef.current.push(timer);
  }, []);

  const clearNotifications = useCallback(() => {
    notifTimersRef.current.forEach((t) => window.clearTimeout(t));
    notifTimersRef.current = [];
    if (bossIntroTimerRef.current !== null) {
      window.clearTimeout(bossIntroTimerRef.current);
      bossIntroTimerRef.current = null;
    }
    setNotifications([]);
  }, []);

  // Mount Phaser 3 engine exactly once
  useEffect(() => {
    if (!hostRef.current || gameRef.current) return;

    const scene = new CampusScene({
      onHudUpdate: (snap) => setHud(snap),
      onMinimapUpdate: (snap) => setMinimap(snap),
      onNotification: pushNotification,
      onBossIntro: (payload) => {
        setBossIntro(payload);
        if (bossIntroTimerRef.current !== null) window.clearTimeout(bossIntroTimerRef.current);
        bossIntroTimerRef.current = window.setTimeout(() => {
          setBossIntro((cur) => (cur?.title === payload.title ? null : cur));
          bossIntroTimerRef.current = null;
        }, 3600);
      },
      onDefeat: (report) => {
        setDefeatReport(report);
      },
      onLevelComplete: async (result) => {
        // Persist progression immediately
        const prev = saveRef.current;
        const completed = Array.from(new Set([...prev.completedLevels, result.levelNumber])).sort(
          (a, b) => a - b
        );
        const unlocked = new Set<AbilityId>(prev.unlockedAbilities);
        if (result.newlyUnlockedAbility) unlocked.add(result.newlyUnlockedAbility);

        const nextUnlockedLvl = Math.min(5, Math.max(prev.highestUnlockedLevel, result.levelNumber + 1));
        const nextBest = { ...prev.bestScores };
        nextBest[result.levelNumber] = Math.max(nextBest[result.levelNumber] || 0, result.score);

        const updated: SaveData = {
          ...prev,
          highestUnlockedLevel: nextUnlockedLvl,
          completedLevels: completed,
          unlockedAbilities: Array.from(unlocked),
          bestScores: nextBest,
          totalFocusSparks: prev.totalFocusSparks + result.focusSparks,
          hasStartedCampaign: true,
        };
        persistSave(updated);
        setSave(updated);
        setLevelResult(result);

        // Fetch Gemini or local honest post-level recap asynchronously
        const insight = await requestLevelInsight(result);
        setLevelResult((cur) =>
          cur && cur.levelNumber === result.levelNumber
            ? { ...cur, insightText: insight.text, insightSource: insight.source }
            : cur
        );
      },
      onRequestEncounterAdjust: (metrics) => requestEncounterAdjustment(metrics),
    });

    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      backgroundColor: '#1E3339',
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
      },
      physics: {
        default: 'arcade',
        arcade: { debug: false },
      },
      scene: [scene],
      render: {
        antialias: true,
        pixelArt: false,
      },
    });
    gameRef.current = game;

    return () => {
      clearNotifications();
      game.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, [clearNotifications, pushNotification]);

  // Keep Phaser prefs synced whenever user changes settings
  useEffect(() => {
    sceneRef.current?.setPreferences({
      character: save.selectedCharacter,
      envPref: save.environmentPref,
      reducedMotion: save.reducedMotion,
      upgrade: save.selectedUpgrade,
    });
  }, [save.selectedCharacter, save.environmentPref, save.reducedMotion, save.selectedUpgrade]);

  // Keep Phaser aware when a React modal is open so Esc closes the modal cleanly
  useEffect(() => {
    sceneRef.current?.setExternalModalOpen(modal !== 'none');
    if (modal === 'none') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modal !== 'upgrade') {
        setModal('none');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal]);

  const startLevel = useCallback(
    (levelNumber: number) => {
      const scene = sceneRef.current;
      if (!scene) return;
      AudioManager.unlock();
      AudioManager.playClick();

      const curSave = saveRef.current;
      if (!curSave.hasStartedCampaign) {
        const next = { ...curSave, hasStartedCampaign: true };
        persistSave(next);
        setSave(next);
      }

      clearNotifications();
      setDefeatReport(null);
      setLevelResult(null);
      setBossIntro(null);
      setModal('none');
      setSelectedLevel(levelNumber);
      setScreen('playing');

      const baseMission = getMissionByLevel(levelNumber);
      scene.startMission({
        mission: baseMission,
        character: curSave.selectedCharacter,
        unlockedAbilities: curSave.unlockedAbilities,
        upgrade: curSave.selectedUpgrade,
        envPref: curSave.environmentPref,
        reducedMotion: curSave.reducedMotion,
        aiSource: 'local',
      });

      // Asynchronously pull optional live Gemini mission, incoming messages & travel-plan group chat flavor
      // (NEVER blocks the game loop or removes required campaign bosses!)
      requestMissionAdaptation(levelNumber)
        .then((res) => {
          if (res.source === 'gemini') {
            sceneRef.current?.applyMissionAdaptation(res.mission);
          } else {
            sceneRef.current?.setAiSource('local');
          }
        })
        .catch(() => {
          /* keep local */
        });

      const primaryEnemy = baseMission.enemyPool[0] || 'ping_sprite';
      requestIncomingMessages({ levelNumber, enemyType: primaryEnemy })
        .then((res) => {
          if (res.source === 'gemini' && res.messages.length > 0) {
            setLiveIncomingMessages(primaryEnemy, res.messages);
          }
        })
        .catch(() => {
          /* keep local */
        });

      if (levelNumber === 2) {
        requestGroupChatEvent({ levelNumber: 2, forceTheme: 'travel' })
          .then((thread) => sceneRef.current?.setBossThread(thread))
          .catch(() => {
            /* keep local */
          });
      }
    },
    [clearNotifications]
  );

  const returnToMenu = useCallback(() => {
    AudioManager.playClick();
    clearNotifications();
    sceneRef.current?.setPaused(false);
    setDefeatReport(null);
    setLevelResult(null);
    setBossIntro(null);
    setModal('none');
    setScreen('menu');
    sceneRef.current?.enterMenuMode();
  }, [clearNotifications]);

  const handleToggleTheme = () => {
    const next: UiTheme = save.uiTheme === 'light' ? 'dark' : 'light';
    setSave((s) => updateSaveSettings(s, { uiTheme: next }));
    AudioManager.playClick();
  };

  const handleCycleEnv = () => {
    const order: EnvironmentPref[] = ['auto', 'day', 'night'];
    const next = order[(order.indexOf(save.environmentPref) + 1) % order.length];
    setSave((s) => updateSaveSettings(s, { environmentPref: next }));
    AudioManager.playClick();
  };

  const handleToggleMute = () => {
    AudioManager.unlock();
    const nextAudio: AudioSettings = { ...save.audio, muted: !save.audio.muted };
    setSave((s) => updateSaveSettings(s, { audio: nextAudio }));
  };

  const handleSelectCharacter = (id: CharacterId) => {
    AudioManager.unlock();
    AudioManager.playClick();
    setSave((s) => updateSaveSettings(s, { selectedCharacter: id }));
  };

  const handleContinueAfterVictory = () => {
    if (!levelResult) return;
    const nextLvl = Math.min(5, levelResult.levelNumber + 1);
    const base = getMissionByLevel(levelResult.levelNumber);
    // Trigger the 3-choice milestone upgrade after Level 4 (Project Lab)
    if (base.triggersUpgradeChoice && !save.selectedUpgrade) {
      setLevelResult(null);
      setPendingNextLevel(nextLvl);
      setModal('upgrade');
      return;
    }
    startLevel(nextLvl);
  };

  const handleChooseUpgrade = (id: UpgradeId) => {
    AudioManager.playClick();
    const updated: SaveData = { ...save, selectedUpgrade: id };
    persistSave(updated);
    setSave(updated);
    setModal('none');
    if (pendingNextLevel) {
      const target = pendingNextLevel;
      setPendingNextLevel(null);
      startLevel(target);
    }
  };

  return (
    <div className="app-root">
      {/* Live Phaser 3 Campus Canvas (stays mounted underneath menus & gameplay) */}
      <div ref={hostRef} className="game-canvas-host" />

      {/* Main Menu */}
      {screen === 'menu' && (
        <MainMenu
          save={save}
          selectedLevel={selectedLevel}
          geminiConfigured={geminiConfigured}
          onSelectLevel={(lvl) => {
            AudioManager.unlock();
            AudioManager.playClick();
            setSelectedLevel(lvl);
          }}
          onPlay={(lvl) => {
            // Let first-time players see the animated Character Select screen cleanly
            if (!save.hasStartedCampaign) {
              setSelectedLevel(lvl);
              setModal('characters');
              return;
            }
            startLevel(lvl);
          }}
          onOpenCharacters={() => {
            AudioManager.unlock();
            setModal('characters');
          }}
          onOpenSettings={() => {
            AudioManager.unlock();
            setModal('settings');
          }}
          onOpenControls={() => {
            AudioManager.unlock();
            setModal('controls');
          }}
          onOpenCredits={() => {
            AudioManager.unlock();
            setModal('credits');
          }}
          onToggleTheme={handleToggleTheme}
          onCycleEnv={handleCycleEnv}
          onToggleMute={handleToggleMute}
          uiTheme={save.uiTheme}
          envPref={save.environmentPref}
        />
      )}

      {/* Active Gameplay HUD */}
      {screen === 'playing' && hud && (
        <>
          <Hud
            hud={hud}
            minimap={minimap}
            character={save.selectedCharacter}
            uiTheme={save.uiTheme}
            muted={save.audio.muted}
            onPause={() => sceneRef.current?.setPaused(!hud.paused)}
            onToggleMute={handleToggleMute}
            onToggleTheme={handleToggleTheme}
            onSelectSpecial={(id) => sceneRef.current?.selectSpecial(id)}
          />
          <NotificationFeed notifications={notifications} />
        </>
      )}

      {/* Dramatic Boss Entrance Banner */}
      {screen === 'playing' && bossIntro && (
        <BossIntroOverlay
          title={bossIntro.title}
          subtitle={bossIntro.subtitle}
          thread={bossIntro.thread}
        />
      )}

      {/* Pause Menu */}
      {screen === 'playing' && hud?.paused && modal === 'none' && !defeatReport && !levelResult && (
        <PauseMenu
          levelTitle={hud.levelTitle}
          onResume={() => sceneRef.current?.setPaused(false)}
          onRestart={() => startLevel(hud.levelNumber)}
          onControls={() => setModal('controls')}
          onSettings={() => setModal('settings')}
          onMainMenu={returnToMenu}
        />
      )}

      {/* Defeat Attribution Screen */}
      {screen === 'playing' && defeatReport && (
        <DefeatModal
          report={defeatReport}
          onRetry={() => startLevel(defeatReport.levelNumber)}
          onMainMenu={returnToMenu}
        />
      )}

      {/* Level Complete Screen */}
      {screen === 'playing' && levelResult && (
        <LevelCompleteModal
          result={levelResult}
          onContinue={handleContinueAfterVictory}
          onReplay={() => startLevel(levelResult.levelNumber)}
          onMainMenu={returnToMenu}
        />
      )}

      {/* Character Select Modal */}
      {modal === 'characters' && (
        <CharacterSelect
          selected={save.selectedCharacter}
          onSelect={handleSelectCharacter}
          onPlay={() => startLevel(selectedLevel)}
          onClose={() => setModal('none')}
          playLabel={`Play Level ${selectedLevel}`}
        />
      )}

      {/* Settings Modal */}
      {modal === 'settings' && (
        <SettingsModal
          uiTheme={save.uiTheme}
          envPref={save.environmentPref}
          audio={save.audio}
          reducedMotion={save.reducedMotion}
          onChangeUiTheme={(uiTheme) => setSave((s) => updateSaveSettings(s, { uiTheme }))}
          onChangeEnvPref={(environmentPref) => setSave((s) => updateSaveSettings(s, { environmentPref }))}
          onChangeAudio={(audio) => setSave((s) => updateSaveSettings(s, { audio }))}
          onChangeReducedMotion={(reducedMotion) => setSave((s) => updateSaveSettings(s, { reducedMotion }))}
          onResetProgress={() => {
            const fresh = resetSaveData();
            setSave(fresh);
            setSelectedLevel(1);
            returnToMenu();
          }}
          onClose={() => setModal('none')}
        />
      )}

      {/* Controls Guide */}
      {modal === 'controls' && <ControlsModal onClose={() => setModal('none')} />}

      {/* About / Credits */}
      {modal === 'credits' && (
        <CreditsModal geminiConfigured={geminiConfigured} onClose={() => setModal('none')} />
      )}

      {/* Milestone Upgrade Picker */}
      {modal === 'upgrade' && <UpgradeModal onSelect={handleChooseUpgrade} />}
    </div>
  );
}

export default App;
