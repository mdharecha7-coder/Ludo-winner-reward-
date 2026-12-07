import type { UserSettings } from '../types/game';

export type SoundEffectName =
  | 'click'
  | 'dice_roll'
  | 'dice_land'
  | 'six_roll'
  | 'token_move'
  | 'capture'
  | 'home_entry'
  | 'ladder'
  | 'snake'
  | 'win'
  | 'lose'
  | 'tournament_win'
  | 'coin'
  | 'reward'
  | 'notification'
  | 'countdown'
  | 'voice_connect';

export type MusicTrack = 'none' | 'lobby' | 'match' | 'tournament' | 'victory';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private settings: UserSettings = {
    masterVolume: 0.75,
    musicVolume: 0.35,
    sfxVolume: 0.85,
    muted: false,
    vibration: true,
    theme: 'dark',
    language: 'en',
    reducedMotion: false,
    highContrastTokens: false,
    autoMoveSingleOption: false,
    allowFriendRequests: true,
    allowVoiceInvites: true,
    showOnlineStatus: true,
    notificationsEnabled: true,
  };
  private currentTrack: MusicTrack = 'none';
  private musicInterval: number | null = null;
  private musicStep = 0;
  private unlocked = false;

  public updateSettings(next: UserSettings): void {
    this.settings = next;
    if (next.muted || next.musicVolume <= 0.01 || next.masterVolume <= 0.01) {
      this.stopMusicLoop();
    } else if (this.unlocked && this.currentTrack !== 'none' && this.musicInterval === null) {
      this.startMusicLoop();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    this.unlocked = true;
    if (this.currentTrack !== 'none' && !this.settings.muted && this.musicInterval === null) {
      this.startMusicLoop();
    }
  }

  public vibrate(pattern: number | number[]): void {
    if (!this.settings.vibration || typeof navigator === 'undefined') return;
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported devices
      }
    }
  }

  private get sfxGain(): number {
    if (this.settings.muted) return 0;
    return Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.sfxVolume));
  }

  private get musicGain(): number {
    if (this.settings.muted) return 0;
    return Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.musicVolume * 0.28));
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.25,
    delay = 0,
    slideTo?: number
  ): void {
    if (!this.ctx || this.sfxGain <= 0.001) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    const peak = volume * this.sfxGain;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(effect: SoundEffectName): void {
    this.unlock();
    if (!this.ctx || this.sfxGain <= 0.001) return;

    switch (effect) {
      case 'click':
        this.playTone(620, 0.06, 'triangle', 0.16, 0, 460);
        break;
      case 'dice_roll':
        for (let i = 0; i < 5; i++) {
          this.playTone(260 + i * 55 + Math.random() * 40, 0.05, 'triangle', 0.14, i * 0.065);
        }
        this.vibrate(25);
        break;
      case 'dice_land':
        this.playTone(190, 0.1, 'sine', 0.28, 0, 110);
        this.playTone(440, 0.08, 'triangle', 0.12, 0.02);
        this.vibrate(20);
        break;
      case 'six_roll':
        this.playTone(523.25, 0.14, 'triangle', 0.24, 0);
        this.playTone(659.25, 0.14, 'triangle', 0.24, 0.07);
        this.playTone(783.99, 0.18, 'triangle', 0.26, 0.14);
        this.playTone(1046.5, 0.28, 'sine', 0.28, 0.21);
        this.vibrate([30, 30, 50]);
        break;
      case 'token_move':
        this.playTone(420, 0.08, 'sine', 0.2, 0, 580);
        break;
      case 'capture':
        this.playTone(520, 0.12, 'sawtooth', 0.22, 0, 160);
        this.playTone(220, 0.18, 'square', 0.16, 0.06, 95);
        this.playTone(760, 0.16, 'triangle', 0.2, 0.14, 980);
        this.vibrate([45, 35, 70]);
        break;
      case 'home_entry':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) =>
          this.playTone(f, 0.22, 'triangle', 0.24, idx * 0.08)
        );
        this.vibrate([35, 25, 60]);
        break;
      case 'ladder':
        [330, 392, 494, 587, 740, 880].forEach((f, idx) =>
          this.playTone(f, 0.12, 'triangle', 0.2, idx * 0.055)
        );
        this.vibrate([20, 20, 40]);
        break;
      case 'snake':
        this.playTone(640, 0.35, 'sawtooth', 0.18, 0, 150);
        this.playTone(420, 0.28, 'triangle', 0.15, 0.12, 110);
        this.vibrate([60, 30, 60]);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((f, idx) =>
          this.playTone(f, idx === 5 ? 0.5 : 0.18, 'triangle', 0.28, idx * 0.11)
        );
        this.vibrate([60, 40, 60, 40, 120]);
        break;
      case 'tournament_win':
        [440, 554.37, 659.25, 880, 1108.73, 1318.5].forEach((f, idx) =>
          this.playTone(f, 0.35, 'triangle', 0.28, idx * 0.095)
        );
        this.vibrate([80, 40, 80, 40, 160]);
        break;
      case 'lose':
        [392, 349.23, 311.13, 261.63].forEach((f, idx) =>
          this.playTone(f, 0.25, 'sine', 0.2, idx * 0.14)
        );
        break;
      case 'coin':
        this.playTone(987.77, 0.09, 'sine', 0.22, 0);
        this.playTone(1318.51, 0.18, 'sine', 0.24, 0.07);
        break;
      case 'reward':
        [587.33, 739.99, 880, 1174.66].forEach((f, idx) =>
          this.playTone(f, 0.22, 'triangle', 0.25, idx * 0.08)
        );
        break;
      case 'notification':
        this.playTone(740, 0.1, 'sine', 0.18, 0);
        this.playTone(987, 0.14, 'sine', 0.18, 0.09);
        break;
      case 'countdown':
        this.playTone(880, 0.06, 'sine', 0.16, 0);
        break;
      case 'voice_connect':
        this.playTone(480, 0.09, 'sine', 0.2, 0);
        this.playTone(720, 0.14, 'sine', 0.22, 0.08);
        break;
    }
  }

  public setMusicTrack(track: MusicTrack): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.musicStep = 0;
    this.stopMusicLoop();
    if (track !== 'none' && this.unlocked && !this.settings.muted && this.settings.musicVolume > 0.01) {
      this.startMusicLoop();
    }
  }

  private stopMusicLoop(): void {
    if (this.musicInterval !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }

  private startMusicLoop(): void {
    if (typeof window === 'undefined') return;
    this.stopMusicLoop();
    const patterns: Record<Exclude<MusicTrack, 'none'>, { tempoMs: number; notes: number[] }> = {
      lobby: { tempoMs: 420, notes: [220, 261.63, 329.63, 293.66, 220, 329.63, 392, 329.63] },
      match: { tempoMs: 280, notes: [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 392] },
      tournament: { tempoMs: 240, notes: [293.66, 349.23, 440, 587.33, 523.25, 440, 349.23, 440] },
      victory: { tempoMs: 300, notes: [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 587.33, 783.99] },
    };

    const activeTrack = this.currentTrack;
    if (activeTrack === 'none') return;
    const config = patterns[activeTrack];

    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || this.musicGain <= 0.001 || this.ctx.state !== 'running') return;
      const note = config.notes[this.musicStep % config.notes.length];
      this.musicStep += 1;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = activeTrack === 'lobby' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(this.musicGain * 0.45, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + config.tempoMs / 1000 * 0.85);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + config.tempoMs / 1000);
    }, config.tempoMs);
  }
}

export const soundEngine = new SoundEngine();
