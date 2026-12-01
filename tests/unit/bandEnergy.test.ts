import { describe, expect, it } from "vitest";
import { bandEnergies, binFrequency, isClap, isSustainedHum, OnsetDetector, spectralFlux } from "../../src/audio/bandEnergy";

const sr = 44100;
const fft = 1024;

function spectrum(peakBin: number, amp = 255): Uint8Array {
  const d = new Uint8Array(fft / 2);
  d[peakBin] = amp;
  return d;
}

describe("band energy math", () => {
  it("binFrequency maps bin to Hz", () => {
    expect(binFrequency(1, sr, fft)).toBeCloseTo(sr / fft, 5);
    expect(binFrequency(0, sr, fft)).toBe(0);
  });

  it("empty input yields zeros", () => {
    expect(bandEnergies(new Uint8Array(0), sr, fft)).toEqual({ bass: 0, mid: 0, treble: 0, level: 0 });
  });

  it("classifies bass", () => {
    // bin 2 ~ 86 Hz -> bass
    const b = bandEnergies(spectrum(2), sr, fft);
    expect(b.bass).toBeGreaterThan(0);
    expect(b.mid).toBe(0);
    expect(b.treble).toBe(0);
  });

  it("classifies mid", () => {
    // bin 20 ~ 861 Hz -> mid
    const b = bandEnergies(spectrum(20), sr, fft);
    expect(b.mid).toBeGreaterThan(0);
    expect(b.bass).toBe(0);
  });

  it("classifies treble", () => {
    // bin 200 ~ 8613 Hz -> treble
    const b = bandEnergies(spectrum(200), sr, fft);
    expect(b.treble).toBeGreaterThan(0);
    expect(b.mid).toBe(0);
  });

  it("normalizes 0..255 to 0..1", () => {
    const full = new Uint8Array(fft / 2).fill(255);
    const b = bandEnergies(full, sr, fft);
    expect(b.level).toBeCloseTo(1, 5);
  });

  it("level is mean across bins", () => {
    const d = new Uint8Array(fft / 2);
    d[0] = 255;
    const b = bandEnergies(d, sr, fft);
    expect(b.level).toBeGreaterThan(0);
    expect(b.level).toBeLessThan(1);
  });

  it("spectralFlux only counts rising energy", () => {
    const prev = new Uint8Array(8).fill(100);
    const curUp = new Uint8Array(8).fill(200);
    const curDown = new Uint8Array(8).fill(0);
    expect(spectralFlux(prev, curUp)).toBeGreaterThan(0);
    expect(spectralFlux(prev, curDown)).toBe(0);
  });

  it("OnsetDetector fires on sharp rise then refractory", () => {
    const det = new OnsetDetector(0.04, 0.1);
    const quiet = new Uint8Array(64).fill(10);
    const loud = new Uint8Array(64).fill(220);
    expect(det.push(quiet, loud, 1)).toBe(true);
    expect(det.push(loud, loud, 1.01)).toBe(false); // no rise
    expect(det.push(loud, quiet, 1.02)).toBe(false); // falling
    expect(det.push(quiet, loud, 1.03)).toBe(false); // within refractory
  });

  it("isClap needs onset + treble + level", () => {
    expect(isClap({ bass: 0.1, mid: 0.2, treble: 0.4, level: 0.4 }, true)).toBe(true);
    expect(isClap({ bass: 0.1, mid: 0.2, treble: 0.4, level: 0.4 }, false)).toBe(false);
    expect(isClap({ bass: 0.1, mid: 0.2, treble: 0.1, level: 0.4 }, true)).toBe(false);
  });

  it("isSustainedHum needs mid + low flux + duration", () => {
    const b = { bass: 0.2, mid: 0.4, treble: 0.1, level: 0.3 };
    expect(isSustainedHum(b, 0.01, 1)).toBe(true);
    expect(isSustainedHum(b, 0.1, 1)).toBe(false);
    expect(isSustainedHum(b, 0.01, 0.1)).toBe(false);
  });
});
