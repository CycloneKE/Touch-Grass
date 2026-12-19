// Synthesized Web Audio API feedback & Afro-party background beat loop
// Zero external audio files, zero data overhead, safe in SSR/Node contexts.

const BEAT_BPM = 112;
const STEP_SECONDS = 60 / BEAT_BPM / 4; // 16th note (~133.9ms)
const SCHEDULE_AHEAD_SEC = 0.14;
const SCHEDULER_INTERVAL_MS = 45;

// Warm D major pentatonic East African kalimba / marimba groove (Hz)
const KALIMBA_STEPS: (number | null)[] = [
  587.33, null, 739.99, null,
  null, 659.25, null, 587.33,
  880.0, null, 739.99, 659.25,
  null, 587.33, 493.88, null,
];

const BASS_STEPS: (number | null)[] = [
  146.83, null, null, 146.83,
  null, null, 110.0, null,
  123.47, null, null, 123.47,
  null, 110.0, null, null,
];

class SoundController {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted: boolean = false;
  private beatEnabled: boolean = true;
  private voiceEnabled: boolean = true;
  private beatWanted: boolean = false;
  private schedulerId: number | null = null;
  private nextStepTime: number = 0;
  private currentStep: number = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = window.localStorage.getItem('touch_grass_muted') === '1';
      this.beatEnabled = window.localStorage.getItem('touch_grass_beat') !== '0';
      this.voiceEnabled = window.localStorage.getItem('touch_grass_voice') !== '0';
    }
  }

  public isVoiceEnabled(): boolean {
    return this.voiceEnabled;
  }

  public toggleVoice(): boolean {
    this.voiceEnabled = !this.voiceEnabled;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('touch_grass_voice', this.voiceEnabled ? '1' : '0');
      if (!this.voiceEnabled && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    }
    return this.voiceEnabled;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('touch_grass_muted', this.muted ? '1' : '0');
    }
    if (this.muted) {
      this.pauseSchedulerOnly();
    } else if (this.beatWanted && this.beatEnabled) {
      this.startScheduler();
    }
    return this.muted;
  }

  public isPartyBeatEnabled(): boolean {
    return this.beatEnabled;
  }

  public togglePartyBeat(): boolean {
    this.beatEnabled = !this.beatEnabled;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('touch_grass_beat', this.beatEnabled ? '1' : '0');
    }
    if (!this.beatEnabled) {
      this.pauseSchedulerOnly();
    } else {
      this.beatWanted = true;
      if (!this.muted) {
        this.startScheduler();
      }
    }
    return this.beatEnabled;
  }

  public startPartyBeat() {
    this.beatWanted = true;
    if (this.muted || !this.beatEnabled) return;
    this.startScheduler();
  }

  public stopPartyBeat() {
    this.beatWanted = false;
    this.pauseSchedulerOnly();
  }

  private pauseSchedulerOnly() {
    if (this.schedulerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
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

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private startScheduler() {
    if (typeof window === 'undefined' || this.schedulerId !== null) return;
    const ctx = this.getContext();
    if (!ctx) return;

    this.nextStepTime = ctx.currentTime + 0.05;
    this.schedulerId = window.setInterval(() => {
      if (this.muted || !this.beatEnabled || !this.beatWanted) {
        this.pauseSchedulerOnly();
        return;
      }
      const activeCtx = this.getContext();
      if (!activeCtx || activeCtx.state !== 'running') return;

      // Resync if tab was backgrounded
      if (this.nextStepTime < activeCtx.currentTime - 0.3) {
        this.nextStepTime = activeCtx.currentTime + 0.04;
      }

      while (this.nextStepTime < activeCtx.currentTime + SCHEDULE_AHEAD_SEC) {
        this.scheduleBeatStep(activeCtx, this.currentStep, this.nextStepTime);
        this.nextStepTime += STEP_SECONDS;
        this.currentStep = (this.currentStep + 1) % 16;
      }
    }, SCHEDULER_INTERVAL_MS);
  }

  private scheduleBeatStep(ctx: AudioContext, step: number, time: number) {
    // 1. Warm Afro-house kick (four-on-the-floor + syncopated step 10)
    if (step === 0 || step === 4 || step === 8 || step === 10 || step === 12) {
      const accent = step % 4 === 0 ? 0.058 : 0.036;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(accent, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.14);
    }

    // 2. Crisp shaker on 16ths / off-beats
    if (step % 2 === 1 || step === 6 || step === 14) {
      const source = ctx.createBufferSource();
      source.buffer = this.getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(4200, time);
      const gain = ctx.createGain();
      const peak = step % 4 === 2 ? 0.022 : 0.014;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(peak, time + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start(time);
      source.stop(time + 0.055);
    }

    // 3. Soft warm pentatonic bassline
    const bassFreq = BASS_STEPS[step];
    if (bassFreq) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassFreq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.036, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.17);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.18);
    }

    // 4. Gentle kalimba accent pluck
    const kalimbaFreq = KALIMBA_STEPS[step];
    if (kalimbaFreq) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kalimbaFreq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.02, time + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(time);
      osc.stop(time + 0.15);
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    delay = 0,
    gainPeak = 0.08
  ) {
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

  private playNoiseSweep(duration = 0.11, gainPeak = 0.032) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(4200, now + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.01);
  }

  public playJoin() {
    // Warm kalimba two-note chime
    this.playTone(523.25, 0.14, 'triangle', 0, 0.08);
    this.playTone(659.25, 0.22, 'triangle', 0.08, 0.08);
  }

  public playTap() {
    this.playTone(440, 0.07, 'sine', 0, 0.05);
  }

  public playTileFlip() {
    this.playNoiseSweep(0.055, 0.022);
    this.playTone(587.33, 0.07, 'triangle', 0.01, 0.055);
  }

  public playTick() {
    this.playTone(784, 0.05, 'square', 0, 0.025);
  }

  public playReveal() {
    this.playTone(392, 0.14, 'triangle', 0, 0.07);
    this.playTone(493.88, 0.14, 'triangle', 0.09, 0.07);
    this.playTone(587.33, 0.26, 'triangle', 0.18, 0.09);
  }

  public playCorrect() {
    // Bright celebratory East African marimba arpeggio
    this.playTone(523.25, 0.12, 'triangle', 0, 0.085);
    this.playTone(659.25, 0.13, 'triangle', 0.07, 0.09);
    this.playTone(783.99, 0.15, 'triangle', 0.14, 0.095);
    this.playTone(1046.5, 0.3, 'sine', 0.21, 0.085);
  }

  public playWrong() {
    // Warm, non-abrasive low woody descent
    this.playTone(246.94, 0.16, 'triangle', 0, 0.075);
    this.playTone(185.0, 0.26, 'triangle', 0.11, 0.07);
  }

  public playTransition() {
    // Crisp shaker sweep + two-note kalimba pickup
    this.playNoiseSweep(0.11, 0.032);
    this.playTone(392.0, 0.11, 'triangle', 0.03, 0.065);
    this.playTone(523.25, 0.18, 'triangle', 0.1, 0.075);
  }

  public playScoreboardFanfare() {
    this.playTone(440.0, 0.12, 'triangle', 0, 0.075);
    this.playTone(554.37, 0.12, 'triangle', 0.08, 0.075);
    this.playTone(659.25, 0.14, 'triangle', 0.16, 0.085);
    this.playTone(880.0, 0.28, 'triangle', 0.24, 0.09);
  }

  public playVictory() {
    this.playTone(523.25, 0.16, 'triangle', 0, 0.085);
    this.playTone(659.25, 0.16, 'triangle', 0.11, 0.085);
    this.playTone(783.99, 0.18, 'triangle', 0.22, 0.095);
    this.playTone(1046.5, 0.42, 'triangle', 0.34, 0.11);
  }

  /** Layered synthesized pub crowd cheer + celebratory brass swell. */
  public playCrowdCheer() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Layered filtered applause / roar noise
    const length = Math.floor(ctx.sampleRate * 0.95);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) {
      const env = Math.sin((i / length) * Math.PI);
      const flutter = 0.72 + 0.28 * Math.sin(i * 0.0085);
      data[i] = (Math.random() * 2 - 1) * env * flutter;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(1150, now);
    band.Q.setValueAtTime(0.65, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.94);
    src.connect(band);
    band.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.96);

    // Warm celebratory brass triad
    this.playTone(523.25, 0.32, 'triangle', 0.04, 0.07);
    this.playTone(659.25, 0.38, 'triangle', 0.12, 0.075);
    this.playTone(783.99, 0.52, 'triangle', 0.2, 0.085);
  }

  /** Stadium pub hype horn (short double-blast vuvuzela-inspired synth chord). */
  public playHornHype() {
    this.playTone(293.66, 0.17, 'sawtooth', 0, 0.032);
    this.playTone(440.0, 0.17, 'triangle', 0, 0.045);
    this.playTone(293.66, 0.34, 'sawtooth', 0.21, 0.038);
    this.playTone(440.0, 0.34, 'triangle', 0.21, 0.055);
  }

  /** Classic game-show time-up / wrong buzzer. */
  public playBuzzer() {
    this.playTone(138.59, 0.32, 'sawtooth', 0, 0.045);
    this.playTone(146.83, 0.32, 'square', 0, 0.025);
  }

  /** Speaks a short callout cue via Web Speech API when voice cues are enabled. */
  public speakCallout(text: string, lang: 'en-US' | 'sw-KE' = 'en-US') {
    if (this.muted || !this.voiceEnabled || typeof window === 'undefined') return;
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = 1.08;
      utterance.pitch = 1.02;
      utterance.volume = 0.85;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore speech synthesis restrictions on locked devices
    }
  }

  public speakCountdown(num: number, languageMix: 'english' | 'swahili' = 'english') {
    if (num < 1 || num > 5) return;
    const swWords: Record<number, string> = { 5: 'tano', 4: 'nne', 3: 'tatu', 2: 'mbili', 1: 'moja' };
    const text = languageMix === 'swahili' ? swWords[num] : String(num);
    this.speakCallout(text, languageMix === 'swahili' ? 'sw-KE' : 'en-US');
  }
}

export const soundFx = new SoundController();
