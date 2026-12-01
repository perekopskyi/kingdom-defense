import type { SoundName, SoundOutput } from './SoundManager';

type Wave = OscillatorType;

interface Tone {
  readonly type: Wave;
  readonly from: number;
  readonly to?: number;
  readonly duration: number;
  readonly delay?: number;
  readonly gain?: number;
}

interface Noise {
  readonly noise: true;
  readonly duration: number;
  /** Low-pass cutoff in Hz, swept from `from` to `to`. */
  readonly from: number;
  readonly to: number;
  readonly delay?: number;
  readonly gain?: number;
}

type Voice = Tone | Noise;

/**
 * Sound recipes, synthesised at runtime so the game ships without audio files.
 * Short, quiet and pitched apart so overlapping effects stay readable.
 */
const RECIPES: Readonly<Record<SoundName, readonly Voice[]>> = {
  arrow: [{ noise: true, duration: 0.08, from: 6000, to: 1500, gain: 0.5 }],
  cannonball: [
    { type: 'sine', from: 140, to: 50, duration: 0.18, gain: 0.9 },
    { noise: true, duration: 0.12, from: 1500, to: 300, gain: 0.5 },
  ],
  bolt: [{ type: 'triangle', from: 900, to: 1600, duration: 0.14, gain: 0.35 }],
  venom: [{ type: 'sine', from: 500, to: 260, duration: 0.12, gain: 0.4 }],
  explosion: [
    { noise: true, duration: 0.45, from: 1800, to: 120, gain: 0.9 },
    { type: 'sine', from: 90, to: 35, duration: 0.35, gain: 0.8 },
  ],
  hit: [{ type: 'square', from: 220, to: 120, duration: 0.05, gain: 0.15 }],
  death: [{ type: 'sawtooth', from: 320, to: 90, duration: 0.18, gain: 0.2 }],
  bossDeath: [
    { type: 'sawtooth', from: 200, to: 30, duration: 1.2, gain: 0.5 },
    { noise: true, duration: 1, from: 2000, to: 80, gain: 0.7 },
  ],
  baseHit: [
    { type: 'square', from: 160, to: 80, duration: 0.25, gain: 0.35 },
    { type: 'square', from: 120, to: 60, duration: 0.25, delay: 0.12, gain: 0.3 },
  ],
  build: [
    { noise: true, duration: 0.1, from: 900, to: 300, gain: 0.6 },
    { type: 'triangle', from: 330, duration: 0.08, delay: 0.06, gain: 0.4 },
    { type: 'triangle', from: 440, duration: 0.1, delay: 0.13, gain: 0.4 },
  ],
  upgrade: [
    { type: 'triangle', from: 523, duration: 0.1, gain: 0.4 },
    { type: 'triangle', from: 659, duration: 0.1, delay: 0.08, gain: 0.4 },
    { type: 'triangle', from: 784, duration: 0.18, delay: 0.16, gain: 0.4 },
  ],
  sell: [
    { type: 'sine', from: 1046, duration: 0.08, gain: 0.35 },
    { type: 'sine', from: 1318, duration: 0.14, delay: 0.07, gain: 0.35 },
  ],
  waveStart: [
    { type: 'sawtooth', from: 220, duration: 0.25, gain: 0.25 },
    { type: 'sawtooth', from: 330, duration: 0.45, delay: 0.22, gain: 0.25 },
  ],
  bossWave: [
    { type: 'sawtooth', from: 110, duration: 0.5, gain: 0.35 },
    { type: 'sawtooth', from: 104, duration: 0.5, delay: 0.45, gain: 0.35 },
    { type: 'sawtooth', from: 82, duration: 0.9, delay: 0.9, gain: 0.4 },
  ],
  waveComplete: [
    { type: 'triangle', from: 392, duration: 0.12, gain: 0.35 },
    { type: 'triangle', from: 523, duration: 0.12, delay: 0.1, gain: 0.35 },
    { type: 'triangle', from: 659, duration: 0.25, delay: 0.2, gain: 0.35 },
  ],
  victory: [
    { type: 'triangle', from: 523, duration: 0.15, gain: 0.4 },
    { type: 'triangle', from: 659, duration: 0.15, delay: 0.15, gain: 0.4 },
    { type: 'triangle', from: 784, duration: 0.15, delay: 0.3, gain: 0.4 },
    { type: 'triangle', from: 1046, duration: 0.6, delay: 0.45, gain: 0.45 },
  ],
  defeat: [
    { type: 'sawtooth', from: 330, to: 310, duration: 0.35, gain: 0.25 },
    { type: 'sawtooth', from: 262, to: 247, duration: 0.35, delay: 0.35, gain: 0.25 },
    { type: 'sawtooth', from: 196, to: 98, duration: 0.9, delay: 0.7, gain: 0.3 },
  ],
  denied: [{ type: 'square', from: 140, duration: 0.12, gain: 0.2 }],
};

/**
 * Plays recipes through WebAudio. The AudioContext is created lazily, on the first sound
 * after a user gesture, because browsers block audio until the page is interacted with.
 */
export class WebAudioOutput implements SoundOutput {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  play(name: SoundName, volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.master) return;
    const start = ctx.currentTime;
    for (const voice of RECIPES[name]) {
      if ('noise' in voice) this.playNoise(ctx, voice, start, volume);
      else this.playTone(ctx, voice, start, volume);
    }
  }

  dispose(): void {
    void this.context?.close();
    this.context = null;
    this.master = null;
  }

  private ensureContext(): AudioContext | null {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return this.context;
    }
    const Ctor = globalThis.AudioContext;
    if (!Ctor) return null;
    this.context = new Ctor();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
    return this.context;
  }

  private envelope(ctx: AudioContext, at: number, duration: number, peak: number): GainNode {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), at + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    gain.connect(this.master!);
    return gain;
  }

  private playTone(ctx: AudioContext, tone: Tone, start: number, volume: number): void {
    const at = start + (tone.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.from, at);
    if (tone.to !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(tone.to, at + tone.duration);
    }
    osc.connect(this.envelope(ctx, at, tone.duration, volume * (tone.gain ?? 1)));
    osc.start(at);
    osc.stop(at + tone.duration + 0.02);
  }

  private playNoise(ctx: AudioContext, noise: Noise, start: number, volume: number): void {
    const at = start + (noise.delay ?? 0);
    const source = ctx.createBufferSource();
    source.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(noise.from, at);
    filter.frequency.exponentialRampToValueAtTime(noise.to, at + noise.duration);
    source.connect(filter);
    filter.connect(this.envelope(ctx, at, noise.duration, volume * (noise.gain ?? 1)));
    source.start(at);
    source.stop(at + noise.duration + 0.02);
  }

  /** One second of white noise, generated once and shared by every noise voice. */
  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    return buffer;
  }
}
