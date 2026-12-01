import type { Quality } from "../types";

export interface QualityConfig {
  dprCap: number;
  dprCapMobile: number;
  planktonCount: number;
  snowCount: number;
  bloom: boolean;
  bloomStrength: number;
  godrays: boolean;
  bellSegments: number;
  tentacleSegments: number;
  fogDensity: number;
}

export const QUALITY: Record<Quality, QualityConfig> = {
  cinematic: {
    dprCap: 2,
    dprCapMobile: 1.5,
    planktonCount: 4200,
    snowCount: 900,
    bloom: true,
    bloomStrength: 0.85,
    godrays: true,
    bellSegments: 96,
    tentacleSegments: 24,
    fogDensity: 0.045,
  },
  balanced: {
    dprCap: 2,
    dprCapMobile: 1.5,
    planktonCount: 1800,
    snowCount: 420,
    bloom: true,
    bloomStrength: 0.6,
    godrays: true,
    bellSegments: 64,
    tentacleSegments: 16,
    fogDensity: 0.05,
  },
  battery: {
    dprCap: 1.5,
    dprCapMobile: 1.5,
    planktonCount: 600,
    snowCount: 150,
    bloom: false,
    bloomStrength: 0.0,
    godrays: false,
    bellSegments: 32,
    tentacleSegments: 12,
    fogDensity: 0.06,
  },
};

export function isMobile(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth < 768;
}

export function effectiveDpr(q: Quality): number {
  const cfg = QUALITY[q];
  const cap = isMobile() ? cfg.dprCapMobile : cfg.dprCap;
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  return Math.min(dpr, cap);
}
