import type { BandEnergy } from "../types";

// Pure band-energy math, tested independently of Web Audio.

export function binFrequency(index: number, sampleRate: number, fftSize: number): number {
  return (index * sampleRate) / fftSize;
}

export function bandEnergies(
  freqData: Uint8Array | number[],
  sampleRate: number,
  fftSize: number,
  bassEnd = 250,
  midEnd = 2000,
): BandEnergy {
  const n = freqData.length;
  if (n === 0) return { bass: 0, mid: 0, treble: 0, level: 0 };

  let bassSum = 0;
  let bassCount = 0;
  let midSum = 0;
  let midCount = 0;
  let trebleSum = 0;
  let trebleCount = 0;
  let total = 0;

  for (let i = 0; i < n; i++) {
    const v = (freqData[i] ?? 0) / 255;
    total += v;
    const f = binFrequency(i, sampleRate, fftSize);
    if (f < bassEnd) {
      bassSum += v;
      bassCount++;
    } else if (f < midEnd) {
      midSum += v;
      midCount++;
    } else {
      trebleSum += v;
      trebleCount++;
    }
  }

  const bass = bassCount ? bassSum / bassCount : 0;
  const mid = midCount ? midSum / midCount : 0;
  const treble = trebleCount ? trebleSum / trebleCount : 0;
  const level = total / n;
  return { bass, mid, treble, level };
}

export function spectralFlux(prev: Uint8Array | number[], cur: Uint8Array | number[]): number {
  const n = Math.min(prev.length, cur.length);
  let flux = 0;
  for (let i = 0; i < n; i++) {
    const diff = (cur[i] ?? 0) - (prev[i] ?? 0);
    if (diff > 0) flux += diff;
  }
  return flux / (n * 255);
}

// onset: rising edge above adaptive threshold with refractory period
export class OnsetDetector {
  private prevFlux = 0;
  private avg = 0;
  private lastOnset = -Infinity;
  constructor(
    private threshold = 0.06,
    private refractory = 0.12,
  ) {}

  push(prev: Uint8Array | number[], cur: Uint8Array | number[], now: number): boolean {
    const flux = spectralFlux(prev, cur);
    this.avg = this.avg * 0.95 + flux * 0.05;
    const rising = flux > this.prevFlux + this.threshold || flux > this.avg * 2.5 + this.threshold;
    const can = now - this.lastOnset > this.refractory;
    this.prevFlux = flux;
    if (rising && can && flux > this.threshold) {
      this.lastOnset = now;
      return true;
    }
    return false;
  }
}

// sustained hum: stable mid energy for a while with low flux
export function isSustainedHum(bands: BandEnergy, flux: number, sustainedForSeconds: number): boolean {
  return bands.mid > 0.25 && bands.bass < 0.5 && flux < 0.04 && sustainedForSeconds > 0.4;
}

// clap-like: sharp broadband onset
export function isClap(bands: BandEnergy, onset: boolean): boolean {
  return onset && bands.treble > 0.25 && bands.level > 0.3;
}
