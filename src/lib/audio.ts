import type { MusicPresetId } from '../types';

export interface MusicPresetMeta {
  id: MusicPresetId;
  title: string;
  mood: string;
  tempoMs: number;
}

export const MUSIC_PRESETS: MusicPresetMeta[] = [
  {
    id: 'romantic-piano',
    title: 'Warm Sanctuary Piano',
    mood: 'Lembut & Intim',
    tempoMs: 1150,
  },
  {
    id: 'acoustic-harp',
    title: 'Garden Strings & Harp',
    mood: 'Hangat & Organik',
    tempoMs: 920,
  },
  {
    id: 'classic-waltz',
    title: 'Evening Ballroom Waltz',
    mood: 'Klasik & Elegan',
    tempoMs: 850,
  },
];

// Gentle harmonic chord progressions (frequencies in Hz)
const PROGRESSIONS: Record<MusicPresetId, number[][]> = {
  'romantic-piano': [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0], // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 392.0], // G6
  ],
  'acoustic-harp': [
    [293.66, 369.99, 440.0, 554.37], // Dmaj7
    [246.94, 293.66, 369.99, 440.0], // Bm7
    [196.0, 246.94, 293.66, 369.99], // Gmaj7
    [220.0, 277.18, 329.63, 440.0], // A
  ],
  'classic-waltz': [
    [261.63, 329.63, 392.0, 523.25], // C
    [196.0, 246.94, 293.66, 440.0], // G9
    [220.0, 261.63, 329.63, 493.88], // Am9
    [174.61, 220.0, 261.63, 392.0], // Fadd9
  ],
};

/**
 * Lightweight ambient background audio engine.
 * Supports either a custom audio URL or built-in gentle Web Audio API harmonies
 * so preview/invitation music works reliably offline without external CDN breaks.
 */
class InvitationAudioEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private htmlAudio: HTMLAudioElement | null = null;
  private masterGain: GainNode | null = null;
  private chordIndex = 0;
  private isPlaying = false;
  private activeKey = '';

  public start(preset: MusicPresetId, customUrl?: string): boolean {
    this.stop();

    const trimmedUrl = customUrl?.trim();
    if (trimmedUrl && /^https?:\/\//i.test(trimmedUrl)) {
      try {
        const audio = new Audio(trimmedUrl);
        audio.loop = true;
        audio.volume = 0.45;
        this.htmlAudio = audio;
        this.activeKey = trimmedUrl;
        this.isPlaying = true;
        void audio.play().catch(() => {
          // If external URL fails to play (CORS/404), gracefully fall back to ambient synth
          this.stopHtmlAudio();
          this.startSynth(preset);
        });
        return true;
      } catch {
        // Fallback below
      }
    }

    return this.startSynth(preset);
  }

  private startSynth(preset: MusicPresetId): boolean {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
      this.masterGain.gain.exponentialRampToValueAtTime(0.11, this.ctx.currentTime + 0.8);
      this.masterGain.connect(this.ctx.destination);

      this.chordIndex = 0;
      this.isPlaying = true;
      this.activeKey = preset;

      const meta = MUSIC_PRESETS.find((m) => m.id === preset) ?? MUSIC_PRESETS[0];
      const progression = PROGRESSIONS[preset] ?? PROGRESSIONS['romantic-piano'];

      const playChord = () => {
        if (!this.ctx || !this.masterGain || !this.isPlaying) return;
        const notes = progression[this.chordIndex % progression.length];
        this.chordIndex += 1;

        const now = this.ctx.currentTime;
        const durSec = (meta.tempoMs * 2.2) / 1000;

        notes.forEach((freq, idx) => {
          if (!this.ctx || !this.masterGain) return;
          const osc = this.ctx.createOscillator();
          const noteGain = this.ctx.createGain();

          osc.type = preset === 'acoustic-harp' ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.14);

          noteGain.gain.setValueAtTime(0.0001, now + idx * 0.14);
          noteGain.gain.linearRampToValueAtTime(
            idx === 0 ? 0.38 : 0.24,
            now + idx * 0.14 + 0.08
          );
          noteGain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + durSec);

          osc.connect(noteGain);
          noteGain.connect(this.masterGain);

          osc.start(now + idx * 0.14);
          osc.stop(now + idx * 0.14 + durSec + 0.05);
        });
      };

      playChord();
      this.timer = window.setInterval(playChord, meta.tempoMs * 2);
      return true;
    } catch {
      this.isPlaying = false;
      return false;
    }
  }

  private stopHtmlAudio() {
    if (this.htmlAudio) {
      this.htmlAudio.pause();
      this.htmlAudio.src = '';
      this.htmlAudio = null;
    }
  }

  public stop() {
    this.isPlaying = false;
    this.activeKey = '';

    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }

    this.stopHtmlAudio();

    if (this.masterGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      } catch {
        // Ignore teardown errors
      }
      this.masterGain = null;
    }
  }

  public getStatus() {
    return {
      isPlaying: this.isPlaying,
      activeKey: this.activeKey,
    };
  }
}

export const audioEngine = new InvitationAudioEngine();
