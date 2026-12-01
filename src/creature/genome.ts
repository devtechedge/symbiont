import type { Biome, Genome, Quality } from "../types";
import { mulberry32 } from "./rng";

const BIOMES: Biome[] = ["Abyss", "Vent", "Glacier"];
const QUALITIES: Quality[] = ["cinematic", "balanced", "battery"];

export const DEFAULT_NAME = "Nautiloid";

export function defaultGenome(): Genome {
  return {
    seed: 0x5eed,
    name: DEFAULT_NAME,
    tentacleCount: 8,
    glow: 0.7,
    bloom: 0.55,
    breathRate: 0.25,
    currentStrength: 0.4,
    planktonDensity: 0.6,
    micSensitivity: 0.5,
    cameraSensitivity: 0.5,
    biome: "Abyss",
    quality: "balanced",
    hue: 0.52,
    scale: 1,
  };
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  const idx = Math.floor(rng() * arr.length);
  return arr[Math.min(idx, arr.length - 1)] as T;
}

export function randomGenome(seed: number, name = DEFAULT_NAME): Genome {
  const rng = mulberry32(seed);
  return {
    seed,
    name,
    tentacleCount: 4 + Math.floor(rng() * 9), // 4..12
    glow: round(0.35 + rng() * 0.6),
    bloom: round(0.2 + rng() * 0.6),
    breathRate: round(0.12 + rng() * 0.28),
    currentStrength: round(0.15 + rng() * 0.55),
    planktonDensity: round(0.3 + rng() * 0.6),
    micSensitivity: round(0.3 + rng() * 0.5),
    cameraSensitivity: round(0.3 + rng() * 0.5),
    biome: pick(rng, BIOMES),
    quality: pick(rng, QUALITIES),
    hue: round(rng()),
    scale: round(0.85 + rng() * 0.35),
  };
}

function round(v: number): number {
  return Math.round(v * 1000) / 1000;
}

export function genomeToSearch(genome: Genome): string {
  return `seed=${genome.seed}`;
}

export function genomeFromSeed(seed: number, name?: string): Genome {
  return randomGenome(seed, name);
}
