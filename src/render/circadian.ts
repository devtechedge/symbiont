// Circadian tint follows the visitor's local clock. No external data.
export interface Circadian {
  hueShift: number; // -1..1 cool->warm
  intensity: number; // 0..1
  warmth: number; // 0..1
}

export function circadianTint(hourFloat: number): Circadian {
  const h = ((hourFloat % 24) + 24) % 24;
  // night (0-5,21-24): cool, dim. day (9-17): warm, bright. dawn/dusk transition.
  const day = smoothstep(5, 9, h) * (1 - smoothstep(17, 21, h));
  return {
    hueShift: (day - 0.5) * 0.6, // warm day, cool night
    intensity: 0.55 + day * 0.45,
    warmth: day,
  };
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
