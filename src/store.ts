import { create } from "zustand";
import type { BandEnergy, Biome, Genome, Mood, Quality, SenseState, Vitals, VisionFrame } from "./types";
import { initialVitals } from "./creature/metabolism";
import { defaultGenome } from "./creature/genome";
import { bootGenome, loadPersisted, savePersisted } from "./persistence/storage";

export interface Runtime {
  mood: Mood;
  vitals: Vitals;
  bands: BandEnergy;
  vision: VisionFrame;
  motion: number;
  proximity: number;
  roomLuminance: number;
  currentTilt: { x: number; y: number };
  fps: number;
  drawCalls: number;
  idleSeconds: number;
  strokeRate: number;
  humSustained: boolean;
  audioArmed: boolean;
}

export interface SymbiontState extends Runtime {
  genome: Genome;
  senses: SenseState;
  muted: boolean;
  onboardingDone: boolean;
  reducedMotion: boolean;
  calm: boolean;
  devOverlay: boolean;
  audioArmed: boolean;
  welcomeBack: boolean;
  theme: "dark" | "light";
  // actions
  setMood: (m: Mood) => void;
  setVitals: (v: Vitals) => void;
  setBands: (b: BandEnergy) => void;
  setVision: (v: VisionFrame) => void;
  setProximity: (p: number) => void;
  setRoomLuminance: (l: number) => void;
  setTilt: (t: { x: number; y: number }) => void;
  setFps: (fps: number) => void;
  setDrawCalls: (n: number) => void;
  setStrokeRate: (r: number) => void;
  setHumSustained: (h: boolean) => void;
  setMotion: (m: number) => void;
  setName: (name: string) => void;
  setBond: (bond: number) => void;
  updateGenome: (patch: Partial<Genome>) => void;
  setGenome: (g: Genome) => void;
  setQuality: (q: Quality) => void;
  setBiome: (b: Biome) => void;
  setSense: (key: keyof SenseState, value: boolean) => void;
  setMuted: (m: boolean) => void;
  toggleMuted: () => void;
  setOnboardingDone: (done: boolean) => void;
  setReducedMotion: (r: boolean) => void;
  setCalm: (c: boolean) => void;
  toggleDevOverlay: () => void;
  setAudioArmed: (a: boolean) => void;
  setWelcomeBack: (w: boolean) => void;
  setTheme: (t: "dark" | "light") => void;
}

const persisted = loadPersisted();
const initialGenome = bootGenome(persisted);
const prefersReduced =
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export const useStore = create<SymbiontState>((set, get) => ({
  // runtime
  mood: "drifting",
  vitals: { ...initialVitals(), bond: persisted.bond ?? initialVitals().bond },
  bands: { bass: 0, mid: 0, treble: 0, level: 0 },
  vision: { motionCentroid: { x: 0, y: 0 }, meanLuminance: 0.5, motion: 0, hasMotion: false },
  motion: 0,
  proximity: 0,
  roomLuminance: 0.5,
  currentTilt: { x: 0, y: 0 },
  fps: 0,
  drawCalls: 0,
  idleSeconds: 0,
  strokeRate: 0,
  humSustained: false,
  audioArmed: false,
  // persistent
  genome: initialGenome.name
    ? { ...initialGenome, name: persisted.name ?? initialGenome.name }
    : initialGenome,
  senses: { mic: false, camera: false, tilt: false, micDenied: false, cameraDenied: false, tiltDenied: false },
  muted: persisted.muted ?? false,
  onboardingDone: persisted.onboardingDone ?? false,
  reducedMotion: persisted.reducedMotion ?? prefersReduced ?? false,
  calm: prefersReduced ?? false,
  devOverlay: false,
  welcomeBack: (persisted.visits ?? 0) > 0,
  theme: "dark",
  // actions
  setMood: (m) => set({ mood: m }),
  setVitals: (v) => set({ vitals: v }),
  setBands: (b) => set({ bands: b }),
  setVision: (v) => set({ vision: v }),
  setProximity: (p) => set({ proximity: p }),
  setRoomLuminance: (l) => set({ roomLuminance: l }),
  setTilt: (t) => set({ currentTilt: t }),
  setFps: (fps) => set({ fps }),
  setDrawCalls: (n) => set({ drawCalls: n }),
  setStrokeRate: (r) => set({ strokeRate: r }),
  setHumSustained: (h) => set({ humSustained: h }),
  setMotion: (m) => set({ motion: m }),
  setName: (name) => {
    set((s) => ({ genome: { ...s.genome, name } }));
    savePersisted({ name, genome: { ...get().genome, name } });
  },
  setBond: (bond) => {
    set((s) => ({ vitals: { ...s.vitals, bond } }));
    savePersisted({ bond });
  },
  updateGenome: (patch) => {
    set((s) => ({ genome: { ...s.genome, ...patch } }));
    savePersisted({ genome: { ...get().genome, ...patch } });
  },
  setGenome: (g) => {
    set({ genome: g });
    savePersisted({ genome: g });
  },
  setQuality: (q) => {
    set((s) => ({ genome: { ...s.genome, quality: q } }));
    savePersisted({ genome: { ...get().genome, quality: q } });
  },
  setBiome: (b) => {
    set((s) => ({ genome: { ...s.genome, biome: b } }));
    savePersisted({ genome: { ...get().genome, biome: b } });
  },
  setSense: (key, value) => set((s) => ({ senses: { ...s.senses, [key]: value } })),
  setMuted: (m) => {
    set({ muted: m });
    savePersisted({ muted: m });
  },
  toggleMuted: () => {
    const m = !get().muted;
    set({ muted: m });
    savePersisted({ muted: m });
  },
  setOnboardingDone: (done) => {
    set({ onboardingDone: done });
    savePersisted({ onboardingDone: done });
  },
  setReducedMotion: (r) => {
    set({ reducedMotion: r, calm: r });
    savePersisted({ reducedMotion: r });
  },
  setCalm: (c) => set({ calm: c }),
  toggleDevOverlay: () => set((s) => ({ devOverlay: !s.devOverlay })),
  setAudioArmed: (a) => set({ audioArmed: a }),
  setWelcomeBack: (w) => set({ welcomeBack: w }),
  setTheme: (t) => set({ theme: t }),
}));

export function defaultGenomeReset(): Genome {
  return defaultGenome();
}
