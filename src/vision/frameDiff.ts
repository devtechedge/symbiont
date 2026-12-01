import type { VisionFrame } from "../types";

// Convert RGBA frame to grayscale luminance (0..255). Pure.
export function toGrayscale(rgba: Uint8ClampedArray | Uint8Array, pixelCount: number): Uint8Array {
  const gray = new Uint8Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    const r = rgba[i * 4] ?? 0;
    const g = rgba[i * 4 + 1] ?? 0;
    const b = rgba[i * 4 + 2] ?? 0;
    // Rec. 601 luma
    gray[i] = (r * 0.299 + g * 0.587 + b * 0.114) | 0;
  }
  return gray;
}

export interface FrameDiffResult {
  frame: VisionFrame;
  nextGray: Uint8Array;
}

export const VISION_WIDTH = 64;
export const VISION_HEIGHT = 48;

export function frameDiff(
  prevGray: Uint8Array | null,
  rgba: Uint8ClampedArray | Uint8Array,
  width = VISION_WIDTH,
  height = VISION_HEIGHT,
  motionThreshold = 18,
): FrameDiffResult {
  const pixelCount = width * height;
  const cur = toGrayscale(rgba, pixelCount);

  let lumSum = 0;
  for (let i = 0; i < pixelCount; i++) lumSum += cur[i] ?? 0;
  const meanLuminance = pixelCount ? lumSum / pixelCount / 255 : 0;

  if (!prevGray || prevGray.length !== pixelCount) {
    return {
      frame: { motionCentroid: { x: 0, y: 0 }, meanLuminance, motion: 0, hasMotion: false },
      nextGray: cur,
    };
  }

  let changed = 0;
  let sumW = 0;
  let sumX = 0;
  let sumY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const diff = Math.abs((cur[idx] ?? 0) - (prevGray[idx] ?? 0));
      if (diff > motionThreshold) {
        changed++;
        const w = diff;
        sumW += w;
        sumX += w * x;
        sumY += w * y;
      }
    }
  }

  const motion = pixelCount ? changed / pixelCount : 0;
  const hasMotion = changed > 0;
  // centroid normalized to -1..1, x right, y up (flip vertical)
  const cx = sumW ? (sumX / sumW / (width - 1)) * 2 - 1 : 0;
  const cyRaw = sumW ? sumY / sumW / (height - 1) : 0;
  const cy = hasMotion ? -(cyRaw * 2 - 1) : 0;

  return {
    frame: { motionCentroid: { x: cx, y: cy }, meanLuminance, motion, hasMotion },
    nextGray: cur,
  };
}
