/**
 * Zero-dependency Web Audio API engine delivering:
 * - Warm celestial ambient birthday score (piano/bell arpeggios + lush pad)
 * - Optional external MP3 playback if configured in birthdayConfig.musicFile
 * - Tactile interaction sound effects (gift open, chimes, balloon pop, letter, fireworks)
 *
 * Strictly obeys browser autoplay rules: audio unlocks only after user gesture.
 */

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private isPlaying = false;
  private isMuted = false;
  private volume = 0.65;
  private chordTimer: number | null = null;
  private stepIndex = 0;
  private customAudio: HTMLAudioElement | null = null;
  private intensity: 'calm' | 'warm' | 'finale' = 'calm';

  // Warm celestial chord progression in D major / B minor / G major / A major (Hz)
  private readonly chords: number[][] = [
    [293.66, 369.99, 440.0, 587.33], // Dmaj7 feel
    [246.94, 293.66, 369.99, 493.88], // Bm7
    [196.0, 246.94, 293.66, 392.0], // Gmaj7
    [220.0, 277.18, 329.63, 440.0], // Aadd9
  ];

  // Delicate music-box melody notes loosely echoing celebration warmth
  private readonly arpeggioPattern = [0, 2, 1, 3, 2, 1, 3, 0];

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.42;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.72;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setIntensity(mode: 'calm' | 'warm' | 'finale'): void {
    this.intensity = mode;
  }

  public setCustomMusicFile(url: string): void {
    if (!url) {
      if (this.customAudio) {
        this.customAudio.pause();
        this.customAudio = null;
      }
      return;
    }
    if (this.customAudio && this.customAudio.src.endsWith(url)) return;
    if (this.customAudio) this.customAudio.pause();
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = this.isMuted ? 0 : this.volume * 0.65;
    this.customAudio = audio;
  }

  public startMusic(): void {
    this.unlock();
    if (this.isPlaying) return;
    this.isPlaying = true;

    if (this.customAudio) {
      this.customAudio.volume = this.isMuted ? 0 : this.volume * 0.65;
      this.customAudio.play().catch(() => {
        // Fallback gracefully to procedural soundtrack if external file fails
        this.customAudio = null;
        this.startProceduralLoop();
      });
      return;
    }
    this.startProceduralLoop();
  }

  public pauseMusic(): void {
    this.isPlaying = false;
    if (this.chordTimer !== null) {
      window.clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
    }
  }

  public toggleMusic(): boolean {
    if (this.isPlaying) {
      this.pauseMusic();
    } else {
      this.startMusic();
    }
    return this.isPlaying;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.06);
    }
    if (this.customAudio) {
      this.customAudio.muted = muted;
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
    if (this.customAudio) {
      this.customAudio.volume = this.isMuted ? 0 : this.volume * 0.65;
    }
  }

  public getState() {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      volume: this.volume,
    };
  }

  private startProceduralLoop(): void {
    if (this.chordTimer !== null) {
      window.clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }

    const scheduleStep = () => {
      if (!this.isPlaying || !this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      const chordIdx = Math.floor(this.stepIndex / 8) % this.chords.length;
      const arpIdx = this.stepIndex % 8;
      const chord = this.chords[chordIdx];

      // Lush warm pad swell on beat 0 of every chord
      if (arpIdx === 0) {
        const padLevel = this.intensity === 'finale' ? 0.09 : this.intensity === 'warm' ? 0.07 : 0.055;
        chord.slice(0, 3).forEach((freq) => {
          this.playPadVoice(freq * 0.5, now, 4.6, padLevel);
        });
      }

      // Delicate music-box bell note
      const noteFreq = chord[this.arpeggioPattern[arpIdx]] * (arpIdx % 4 === 3 ? 2 : 1);
      const bellLevel = this.intensity === 'finale' ? 0.14 : this.intensity === 'warm' ? 0.11 : 0.085;
      this.playBellNote(noteFreq, now, 1.9, bellLevel);

      // Extra shimmer high harmonic on finale
      if (this.intensity === 'finale' && arpIdx % 2 === 0) {
        this.playBellNote(chord[3] * 2, now + 0.08, 1.6, 0.06);
      }

      this.stepIndex++;
      const stepMs = this.intensity === 'finale' ? 460 : this.intensity === 'warm' ? 540 : 620;
      this.chordTimer = window.setTimeout(scheduleStep, stepMs);
    };

    scheduleStep();
  }

  private playPadVoice(freq: number, startTime: number, duration: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, startTime);
    filter.Q.value = 1.0;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.9);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.1);
  }

  private playBellNote(freq: number, startTime: number, duration: number, peak: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const oscOver = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    oscOver.type = 'sine';
    oscOver.frequency.setValueAtTime(freq * 2.0, startTime);

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.2;

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    oscOver.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.musicGain);

    osc.start(startTime);
    oscOver.start(startTime);
    osc.stop(startTime + duration + 0.05);
    oscOver.stop(startTime + duration + 0.05);
  }

  public playGiftOpen(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, i) => {
      this.playSfxChime(freq, now + i * 0.075, 1.8, 0.16);
    });
    // Soft warm whoosh noise
    this.playFilteredNoise(now, 0.85, 320, 1800, 0.12);
  }

  public playStoryChime(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    this.playSfxChime(587.33, now, 1.1, 0.08);
    this.playSfxChime(880.0, now + 0.09, 1.4, 0.06);
  }

  public playCelebrationBurst(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const fanfare = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    fanfare.forEach((freq, idx) => {
      this.playSfxChime(freq, now + idx * 0.055, 1.5, 0.14);
    });
    this.playFilteredNoise(now, 0.45, 500, 3200, 0.16);
  }

  public playWishChime(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    // Gentle blow-out air sound
    this.playFilteredNoise(now, 0.55, 1200, 260, 0.16);
    // Ascending celestial twinkle
    const sparkle = [659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
    sparkle.forEach((f, i) => {
      this.playSfxChime(f, now + 0.25 + i * 0.085, 1.6, 0.11);
    });
  }

  public playBalloonPop(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Crisp pop transient
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.085);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);

    // Burst noise + magical sparkle chord
    this.playFilteredNoise(now, 0.09, 1800, 4200, 0.22);
    this.playSfxChime(880, now + 0.06, 0.9, 0.09);
    this.playSfxChime(1174.66, now + 0.12, 1.1, 0.08);
  }

  public playEnvelopeOpen(): void {
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    // Wax seal crisp tap
    this.playSfxChime(240, now, 0.15, 0.14);
    // Paper rustle
    this.playFilteredNoise(now + 0.12, 0.65, 900, 2600, 0.1);
    // Warm emotional harp triad
    [440.0, 554.37, 659.25, 880.0].forEach((f, idx) => {
      this.playSfxChime(f, now + 0.35 + idx * 0.11, 2.2, 0.09);
    });
  }

  public playFireworkPop(): void {
    if (!this.ctx || !this.sfxGain || this.isMuted || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const pitch = 110 + Math.random() * 45;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.22);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);

    // Subtle sparkle crackle
    this.playFilteredNoise(now + 0.02, 0.28, 2200, 5000, 0.045);
  }

  private playSfxChime(freq: number, startTime: number, duration: number, peak: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private playFilteredNoise(
    startTime: number,
    duration: number,
    startFreq: number,
    endFreq: number,
    peak: number,
  ): void {
    if (!this.ctx || !this.sfxGain) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(startFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), startTime + duration);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + Math.min(0.05, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    source.start(startTime);
    source.stop(startTime + duration + 0.02);
  }

  public dispose(): void {
    this.pauseMusic();
    if (this.customAudio) {
      this.customAudio.src = '';
      this.customAudio = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
