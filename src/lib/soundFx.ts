// Synthesized Web Audio API feedback (zero external audio files, zero data overhead)

class SoundController {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = window.localStorage.getItem('touch_grass_muted') === '1';
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('touch_grass_muted', this.muted ? '1' : '0');
    }
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'triangle', delay = 0, gainPeak = 0.08) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJoin() {
    // Warm kalimba two-note chime
    this.playTone(523.25, 0.14, 'triangle', 0, 0.08);
    this.playTone(659.25, 0.22, 'triangle', 0.08, 0.08);
  }

  public playTap() {
    this.playTone(440, 0.07, 'sine', 0, 0.05);
  }

  public playTick() {
    this.playTone(784, 0.05, 'square', 0, 0.025);
  }

  public playReveal() {
    this.playTone(392, 0.14, 'triangle', 0, 0.07);
    this.playTone(493.88, 0.14, 'triangle', 0.09, 0.07);
    this.playTone(587.33, 0.26, 'triangle', 0.18, 0.09);
  }

  public playVictory() {
    this.playTone(523.25, 0.16, 'triangle', 0, 0.08);
    this.playTone(659.25, 0.16, 'triangle', 0.11, 0.08);
    this.playTone(783.99, 0.18, 'triangle', 0.22, 0.09);
    this.playTone(1046.5, 0.36, 'triangle', 0.34, 0.1);
  }
}

export const soundFx = new SoundController();
