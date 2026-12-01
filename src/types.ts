export type Mood = "drifting" | "curious" | "delighted" | "startled" | "resting";

export const MOODS: readonly Mood[] = ["drifting", "curious", "delighted", "startled", "resting"];

export type Quality = "cinematic" | "balanced" | "battery";

export type Biome = "Abyss" | "Vent" | "Glacier";

export const BIOMES: readonly Biome[] = ["Abyss", "Vent", "Glacier"];

export interface Genome {
  seed: number;
  name: string;
  tentacleCount: number;
  glow: number;
  bloom: number;
  breathRate: number;
  currentStrength: number;
  planktonDensity: number;
  micSensitivity: number;
  cameraSensitivity: number;
  biome: Biome;
  quality: Quality;
  hue: number;
  scale: number;
}

export interface Vitals {
  energy: number; // 0..1
  curiosity: number; // 0..1
  bond: number; // 0..1
}

export interface SenseState {
  mic: boolean;
  camera: boolean;
  tilt: boolean;
  micDenied: boolean;
  cameraDenied: boolean;
  tiltDenied: boolean;
}

export interface BandEnergy {
  bass: number;
  mid: number;
  treble: number;
  level: number;
}

export interface VisionFrame {
  motionCentroid: { x: number; y: number };
  meanLuminance: number;
  motion: number;
  hasMotion: boolean;
}
