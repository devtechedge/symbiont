// Fully synthesized Web Audio. Zero asset files. Nothing leaves the device.
// Arm on first gesture per autoplay policy; default ON after arming; master mute kills all sound.

const PENTATONIC = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25]; // C pentatonic-ish

export type ChimeEvent =
  | "delighted"
  | "startled"
  | "curious"
  | "resting"
  | "drifting"
  | "name"
  | "mute"
  | "unmute"
  | "snapshot"
  | "randomize"
  | "reset"
  | "call"
  | "sense-on"
  | "sense-off"
  | "toggle";

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private breathGain: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private armed = false;
  private baseVolume = 0.5;

  get isArmed(): boolean {
    return this.armed;
  }

  async arm(): Promise<void> {
    if (this.armed) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.baseVolume;
    this.master.connect(this.ctx.destination);
    this.noiseBuffer = makeNoiseBuffer(this.ctx, 2);
    this.startAmbience();
    this.armed = true;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.linearRampToValueAtTime(muted ? 0 : this.baseVolume, t + 0.08);
    }
  }

  setVolume(v: number): void {
    this.baseVolume = v;
    if (this.master && !this.muted && this.ctx) this.master.gain.value = v;
  }

  private startAmbience(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 60;
    const gain = ctx.createGain();
    gain.gain.value = 0.09;
    // breath swell node
    const breath = ctx.createGain();
    breath.gain.value = 1;
    src.connect(hp).connect(lp).connect(breath).connect(gain).connect(this.master);
    src.start();
    this.noiseSource = src;
    this.ambienceGain = gain;
    this.breathGain = breath;
  }

  // procedural respiration: call each frame with 0..1 breath phase amplitude
  breathe(amount: number, depth = 0.5): void {
    if (!this.ctx || !this.breathGain) return;
    const t = this.ctx.currentTime;
    const target = 1 - depth * 0.5 + amount * depth;
    this.breathGain.gain.setTargetAtTime(target, t, 0.08);
  }

  // audio reactivity: room light + band energies nudge ambience
  react(bands: { bass: number; mid: number; treble: number; level: number }): void {
    if (!this.ctx || !this.ambienceGain) return;
    const t = this.ctx.currentTime;
    const target = 0.07 + bands.level * 0.12 + bands.bass * 0.05;
    this.ambienceGain.gain.setTargetAtTime(target, t, 0.12);
  }

  chime(event: ChimeEvent): void {
    if (!this.ctx || !this.master || !this.armed) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const idx = chimeNoteIndex(event);
    const freq = PENTATONIC[idx % PENTATONIC.length] ?? PENTATONIC[0]!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    filter.Q.value = 6;
    osc.type = event === "startled" ? "sawtooth" : "sine";
    osc.frequency.value = freq;
    const dur = event === "startled" ? 0.18 : 0.4;
    const peak = event === "startled" ? 0.22 : 0.16;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    // slight detuned layer for warmth
    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = freq * 1.5;
    osc2.connect(gain);
    osc.connect(filter).connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    osc2.start(t);
    osc2.stop(t + dur + 0.02);
    osc2.detune.value = 4;
  }

  // synthesized pentatonic call in response to being spoken to / hum
  call(): void {
    if (!this.ctx || !this.master || !this.armed) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const notes = [0, 2, 4, 3, 1].map((i) => PENTATONIC[i] ?? PENTATONIC[0]!);
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = t + i * 0.09;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
      osc.connect(gain).connect(this.master!);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  dispose(): void {
    try {
      this.noiseSource?.stop();
    } catch {
      /* already stopped */
    }
    this.noiseSource?.disconnect();
    this.ambienceGain?.disconnect();
    this.breathGain?.disconnect();
    this.master?.disconnect();
    void this.ctx?.close();
    this.ctx = null;
    this.master = null;
    this.armed = false;
  }
}

function chimeNoteIndex(event: ChimeEvent): number {
  switch (event) {
    case "delighted": return 4;
    case "startled": return 7;
    case "curious": return 3;
    case "resting": return 0;
    case "drifting": return 1;
    case "name": return 5;
    case "mute": return 0;
    case "unmute": return 4;
    case "snapshot": return 6;
    case "randomize": return 2;
    case "reset": return 1;
    case "call": return 5;
    case "sense-on": return 3;
    case "sense-off": return 0;
    case "toggle": return 2;
    default: return 0;
  }
}

function makeNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // filtered-ish noise: smooth random walk
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3;
  }
  return buffer;
}

// singleton
export const audio = new AudioEngine();
