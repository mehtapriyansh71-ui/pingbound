import type { AudioSettings } from '../types/game';

export type MusicMood = 'menu' | 'explore' | 'combat' | 'boss' | 'victory' | 'defeat' | 'none';

/**
 * Original procedural Web Audio API sound engine for PINGBOUND.
 * Produces warm indie-game BGM loops and crisp combat SFX without external assets
 * or copyrighted audio. Respects browser autoplay restrictions.
 */
class AudioManagerClass {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private settings: AudioSettings = {
    masterVolume: 0.75,
    musicVolume: 0.45,
    sfxVolume: 0.85,
    muted: false,
  };
  private currentMood: MusicMood = 'none';
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private lastPingAt = 0;
  private lastStepAt = 0;

  configure(settings: AudioSettings): void {
    this.settings = { ...settings };
    this.applyVolumes();
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Autoplay policy may wait for next gesture
      });
    }
    if (this.currentMood !== 'none' && this.musicTimer === null) {
      this.startLoop();
    }
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const m = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(m * 0.6, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVolume * 0.32, now, 0.06);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.7, now, 0.03);
  }

  setMood(mood: MusicMood): void {
    if (this.currentMood === mood) return;
    this.currentMood = mood;
    this.stepIdx = 0;
    this.stopLoop();
    if (mood === 'none') return;
    if (mood === 'victory') {
      this.playFanfare(true);
      return;
    }
    if (mood === 'defeat') {
      this.playFanfare(false);
      return;
    }
    this.startLoop();
  }

  private stopLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private startLoop(): void {
    if (typeof window === 'undefined' || !this.ctx || this.currentMood === 'none') return;
    const tempoMs =
      this.currentMood === 'boss'
        ? 165
        : this.currentMood === 'combat'
          ? 210
          : this.currentMood === 'explore'
            ? 290
            : 340;
    this.tickMusic();
    this.musicTimer = window.setInterval(() => this.tickMusic(), tempoMs);
  }

  private tickMusic(): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const s = this.stepIdx++;

    const patterns: Record<Exclude<MusicMood, 'none' | 'victory' | 'defeat'>, { bass: number[]; lead: number[]; wave: OscillatorType }> = {
      menu: {
        bass: [196, 196, 220, 174.6, 196, 196, 261.6, 246.9],
        lead: [392, 0, 493.9, 0, 523.3, 493.9, 440, 0, 392, 0, 440, 493.9, 587.3, 0, 523.3, 0],
        wave: 'triangle',
      },
      explore: {
        bass: [261.6, 261.6, 220, 220, 174.6, 174.6, 196, 196],
        lead: [523.3, 0, 659.3, 587.3, 523.3, 0, 440, 0, 392, 440, 523.3, 0, 493.9, 0, 392, 0],
        wave: 'sine',
      },
      combat: {
        bass: [146.8, 146.8, 174.6, 146.8, 164.8, 164.8, 196, 130.8],
        lead: [293.7, 349.2, 440, 349.2, 523.3, 440, 392, 329.6, 293.7, 440, 466.2, 440, 392, 349.2, 329.6, 0],
        wave: 'triangle',
      },
      boss: {
        bass: [110, 110, 116.5, 110, 130.8, 110, 98, 103.8],
        lead: [220, 0, 261.6, 220, 329.6, 311.1, 293.7, 261.6, 220, 246.9, 261.6, 293.7, 329.6, 0, 246.9, 196],
        wave: 'sawtooth',
      },
    };

    const p = patterns[this.currentMood as keyof typeof patterns];
    if (!p) return;

    const bassFreq = p.bass[s % p.bass.length];
    if (bassFreq > 0) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = this.currentMood === 'boss' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(bassFreq, now);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(this.currentMood === 'boss' ? 420 : 520, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(this.currentMood === 'boss' ? 0.16 : 0.12, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(filt).connect(g).connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    const leadFreq = p.lead[s % p.lead.length];
    if (leadFreq > 0) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = p.wave;
      osc.frequency.setValueAtTime(leadFreq, now);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(this.currentMood === 'boss' ? 1100 : 1800, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.075, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(filt).connect(g).connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    // Subtle soft percussion tick on combat / boss
    if ((this.currentMood === 'combat' || this.currentMood === 'boss') && s % 2 === 0) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(s % 4 === 0 ? 115 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.07);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(g).connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.09);
    }
  }

  private playFanfare(victory: boolean): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const notes = victory ? [392, 493.9, 587.3, 784] : [329.6, 293.7, 261.6, 196];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.musicGain) return;
      const t = now + idx * (victory ? 0.11 : 0.18);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = victory ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + (victory ? 0.42 : 0.5));
      osc.connect(g).connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    vol = 0.2,
    delay = 0
  ): void {
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running' || this.settings.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
    }
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(g).connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playFootstep(): void {
    const now = performance.now();
    if (now - this.lastStepAt < 240) return;
    this.lastStepAt = now;
    this.tone(130 + Math.random() * 25, 65, 0.05, 'sine', 0.045);
  }

  playShoot(): void {
    this.tone(620, 310, 0.09, 'triangle', 0.16);
    this.tone(920, 480, 0.06, 'sine', 0.08, 0.01);
  }

  playHit(): void {
    this.tone(240, 120, 0.08, 'square', 0.11);
  }

  playEnemyDefeat(): void {
    this.tone(420, 740, 0.09, 'triangle', 0.16);
    this.tone(680, 980, 0.12, 'sine', 0.12, 0.05);
  }

  playPlayerHurt(): void {
    this.tone(190, 78, 0.18, 'sawtooth', 0.2);
  }

  playDash(): void {
    this.tone(260, 620, 0.12, 'sine', 0.12);
  }

  playPulse(): void {
    this.tone(180, 520, 0.22, 'triangle', 0.24);
    this.tone(480, 120, 0.25, 'sine', 0.16, 0.04);
  }

  playShield(): void {
    this.tone(440, 660, 0.16, 'sine', 0.16);
    this.tone(660, 880, 0.2, 'triangle', 0.12, 0.06);
  }

  playTimeBubble(): void {
    this.tone(680, 260, 0.3, 'sine', 0.18);
  }

  playFlowState(): void {
    this.tone(330, 660, 0.14, 'triangle', 0.16);
    this.tone(440, 880, 0.18, 'triangle', 0.16, 0.06);
  }

  playPickup(isMissionItem = false): void {
    if (isMissionItem) {
      this.tone(523.3, 523.3, 0.09, 'triangle', 0.2);
      this.tone(659.3, 659.3, 0.1, 'triangle', 0.2, 0.07);
      this.tone(784, 1046.5, 0.22, 'sine', 0.18, 0.14);
    } else {
      this.tone(587.3, 880, 0.11, 'sine', 0.14);
    }
  }

  playNotification(): void {
    const now = performance.now();
    if (now - this.lastPingAt < 900) return; // Prevent noisy continuous pings
    this.lastPingAt = now;
    this.tone(784, 784, 0.07, 'sine', 0.11);
    this.tone(1046.5, 1046.5, 0.1, 'sine', 0.09, 0.06);
  }

  playWaveWarning(): void {
    this.tone(293.7, 293.7, 0.12, 'triangle', 0.16);
    this.tone(369.9, 369.9, 0.16, 'triangle', 0.16, 0.14);
  }

  playBossIntro(): void {
    this.tone(130.8, 98, 0.45, 'sawtooth', 0.22);
    this.tone(196, 130.8, 0.45, 'triangle', 0.2, 0.1);
    this.tone(98, 65.4, 0.55, 'sawtooth', 0.18, 0.32);
  }

  playBossAttack(): void {
    this.tone(220, 110, 0.18, 'sawtooth', 0.15);
  }

  playBossDefeat(): void {
    this.tone(261.6, 523.3, 0.22, 'triangle', 0.22);
    this.tone(392, 784, 0.26, 'triangle', 0.22, 0.12);
    this.tone(523.3, 1046.5, 0.38, 'sine', 0.22, 0.26);
  }

  playClick(): void {
    this.tone(520, 420, 0.045, 'sine', 0.1);
  }
}

export const AudioManager = new AudioManagerClass();
