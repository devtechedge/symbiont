import { describe, expect, it } from "vitest";
import { frameDiff, toGrayscale, VISION_HEIGHT, VISION_WIDTH } from "../../src/vision/frameDiff";

const W = 4;
const H = 4;
const PC = W * H;

function rgba(gray: number[]): Uint8ClampedArray {
  const out = new Uint8ClampedArray(PC * 4);
  for (let i = 0; i < PC; i++) {
    out[i * 4] = gray[i] ?? 0;
    out[i * 4 + 1] = gray[i] ?? 0;
    out[i * 4 + 2] = gray[i] ?? 0;
    out[i * 4 + 3] = 255;
  }
  return out;
}

describe("worker frame-diff", () => {
  it("dimensions are 64x48 by default", () => {
    expect(VISION_WIDTH).toBe(64);
    expect(VISION_HEIGHT).toBe(48);
  });

  it("grayscale rec601 conversion", () => {
    const g = toGrayscale(new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]), 2);
    expect(g[0]).toBe(76); // 255*0.299
    expect(g[1]).toBe(149); // 255*0.587
  });

  it("no motion on first frame (no prev)", () => {
    const r = frameDiff(null, rgba(new Array(PC).fill(100)), W, H);
    expect(r.frame.motion).toBe(0);
    expect(r.frame.hasMotion).toBe(false);
  });

  it("no motion on identical frames", () => {
    const f = rgba(new Array(PC).fill(100));
    const first = frameDiff(null, f, W, H);
    const second = frameDiff(first.nextGray, f, W, H);
    expect(second.frame.motion).toBe(0);
  });

  it("mean luminance normalized 0..1", () => {
    const dark = frameDiff(null, rgba(new Array(PC).fill(0)), W, H);
    const light = frameDiff(null, rgba(new Array(PC).fill(255)), W, H);
    expect(dark.frame.meanLuminance).toBe(0);
    expect(light.frame.meanLuminance).toBeCloseTo(1, 5);
  });

  it("detects motion and motion fraction", () => {
    const a = new Array(PC).fill(0);
    const b = new Array(PC).fill(0);
    b[5] = 255;
    const first = frameDiff(null, rgba(a), W, H);
    const second = frameDiff(first.nextGray, rgba(b), W, H);
    expect(second.frame.hasMotion).toBe(true);
    expect(second.frame.motion).toBeGreaterThan(0);
    expect(second.frame.motion).toBeLessThanOrEqual(1);
  });

  it("motion centroid weighted toward changed pixel, normalized -1..1", () => {
    const a = new Array(PC).fill(0);
    const b = new Array(PC).fill(0);
    b[15] = 255; // bottom-right pixel in 4x4
    const first = frameDiff(null, rgba(a), W, H);
    const second = frameDiff(first.nextGray, rgba(b), W, H);
    expect(second.frame.motionCentroid.x).toBeGreaterThan(0); // right
    expect(second.frame.motionCentroid.y).toBeLessThan(0); // up (bottom -> -1 after flip)
    expect(second.frame.motionCentroid.x).toBeGreaterThanOrEqual(-1);
    expect(second.frame.motionCentroid.x).toBeLessThanOrEqual(1);
  });

  it("respects motion threshold", () => {
    const a = new Array(PC).fill(100);
    const b = new Array(PC).fill(100);
    b[0] = 105; // small change below threshold
    const first = frameDiff(null, rgba(a), W, H);
    const second = frameDiff(first.nextGray, rgba(b), W, H, 18);
    expect(second.frame.hasMotion).toBe(false);
  });
});
