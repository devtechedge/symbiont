import type { Genome } from "../types";
import { defaultGenome, genomeFromSeed } from "../creature/genome";

const KEY = "symbiont.v1";

export interface PersistedState {
  name: string;
  bond: number;
  genome: Genome;
  onboardingDone: boolean;
  muted: boolean;
  reducedMotion: boolean;
  lastSeen: number;
  visits: number;
}

function safeStorage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = "__symbiont_probe__";
    s.setItem(probe, "1");
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function loadPersisted(): Partial<PersistedState> {
  const s = safeStorage();
  if (!s) return {};
  try {
    const raw = s.getItem(KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedState>;
  } catch {
    return {};
  }
}

export function savePersisted(state: Partial<PersistedState>): void {
  const s = safeStorage();
  if (!s) return;
  try {
    const prev = loadPersisted();
    s.setItem(KEY, JSON.stringify({ ...prev, ...state }));
  } catch {
    /* quota or disabled; non-fatal */
  }
}

export function clearPersisted(): void {
  safeStorage()?.removeItem(KEY);
}

// Share genome via URL seed; reproduces the exact randomized creature.
export function readSeedFromUrl(): number | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const seedStr = params.get("seed");
  if (seedStr === null) return null;
  const seed = Number.parseInt(seedStr, 10);
  return Number.isFinite(seed) ? seed >>> 0 : null;
}

export function shareUrl(genome: Genome): string {
  const base = typeof window !== "undefined" ? window.location.origin + window.location.pathname : "";
  return `${base}?seed=${genome.seed}`;
}

export function bootGenome(persisted: Partial<PersistedState>): Genome {
  const seedFromUrl = readSeedFromUrl();
  if (seedFromUrl !== null) return genomeFromSeed(seedFromUrl, persisted.name ?? persisted.genome?.name);
  return persisted.genome ?? defaultGenome();
}
