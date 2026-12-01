import { bandEnergies, isClap, isSustainedHum, OnsetDetector, spectralFlux } from "../audio/bandEnergy";
import { audio } from "../audio/engine";
import { useStore } from "../store";
import type { BandEnergy } from "../types";

// Optional microphone sense. AnalyserNode FFT -> bass/mid/treble + onset.
// Claps startle. Sustained hums soothe. Answers with synthesized pentatonic calls.
// No audio ever leaves the device. No recording.

let stream: MediaStream | null = null;
let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let freq: Uint8Array = new Uint8Array(0);
let prevFreq: Uint8Array = new Uint8Array(0);
let running = false;
const onset = new OnsetDetector(0.05, 0.12);
let humSince = 0;
let lastHum = false;
let lastCall = 0;
let micSensitivity = 0.5;

export async function startMic(sensitivity = 0.5): Promise<boolean> {
  const store = useStore.getState();
  micSensitivity = sensitivity;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  } catch {
    store.setSense("micDenied", true);
    store.setSense("mic", false);
    return false;
  }
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new Ctx();
  const source = ctx.createMediaStreamSource(stream);
  analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.8;
  source.connect(analyser); // not connected to output; no playback
  freq = new Uint8Array(analyser.frequencyBinCount);
  prevFreq = new Uint8Array(analyser.frequencyBinCount);
  running = true;
  store.setSense("micDenied", false);
  store.setSense("mic", true);
  return true;
}

export function setMicSensitivity(s: number): void {
  micSensitivity = s;
}

// called once per render frame (one rAF loop)
export function tickMic(): void {
  if (!running || !analyser || !ctx) return;
  analyser.getByteFrequencyData(freq as Uint8Array<ArrayBuffer>);
  const sampleRate = ctx.sampleRate;
  const fftSize = analyser.fftSize;
  const raw = bandEnergies(freq, sampleRate, fftSize);
  const gain = 0.5 + micSensitivity * 1.5;
  const bands: BandEnergy = {
    bass: clamp01(raw.bass * gain),
    mid: clamp01(raw.mid * gain),
    treble: clamp01(raw.treble * gain),
    level: clamp01(raw.level * gain),
  };
  const flux = spectralFlux(prevFreq, freq);
  const now = performance.now() / 1000;
  const onsetNow = onset.push(prevFreq, freq, now);
  prevFreq.set(freq);

  const store = useStore.getState();
  store.setBands(bands);

  // clap startle
  if (isClap(bands, onsetNow)) {
    store.setMotion(1);
    audio.chime("startled");
  }

  // sustained hum soothes
  const hum = isSustainedHum(bands, flux, humSince);
  if (bands.mid > 0.25 && bands.bass < 0.5 && flux < 0.04) humSince += 1 / 60;
  else humSince = 0;
  if (hum !== lastHum) {
    lastHum = hum;
    store.setHumSustained(hum);
    if (hum && now - lastCall > 1.5) {
      audio.call(); // answer synthesized pentatonic
      lastCall = now;
    }
  }
}

export function stopMic(): void {
  running = false;
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  analyser?.disconnect();
  analyser = null;
  void ctx?.close();
  ctx = null;
  useStore.getState().setSense("mic", false);
  useStore.getState().setBands({ bass: 0, mid: 0, treble: 0, level: 0 });
  useStore.getState().setHumSustained(false);
}

export function isMicActive(): boolean {
  return running;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}
