import * as THREE from "three";
import type { Biome } from "../types";

export interface BiomePalette {
  background: THREE.Color;
  fog: THREE.Color;
  color: THREE.Color;
  rim: THREE.Color;
  emissive: THREE.Color;
  accent: THREE.Color;
  plankton: THREE.Color;
  snow: THREE.Color;
  godray: THREE.Color;
  hueShift: number;
}

export const BIOME_PALETTES: Record<Biome, BiomePalette> = {
  Abyss: {
    background: new THREE.Color("#060912"),
    fog: new THREE.Color("#081022"),
    color: new THREE.Color("#0e3a5c"),
    rim: new THREE.Color("#2ee6d6"),
    emissive: new THREE.Color("#2ee6d6"),
    accent: new THREE.Color("#ff2e88"),
    plankton: new THREE.Color("#7ff7ff"),
    snow: new THREE.Color("#b9c4d8"),
    godray: new THREE.Color("#8a5cf6"),
    hueShift: 0.52,
  },
  Vent: {
    background: new THREE.Color("#0a0712"),
    fog: new THREE.Color("#160a14"),
    color: new THREE.Color("#3a1226"),
    rim: new THREE.Color("#ffb454"),
    emissive: new THREE.Color("#ff6f61"),
    accent: new THREE.Color("#ff2e88"),
    plankton: new THREE.Color("#ffb454"),
    snow: new THREE.Color("#d8cfbf"),
    godray: new THREE.Color("#ff6f61"),
    hueShift: 0.08,
  },
  Glacier: {
    background: new THREE.Color("#060a14"),
    fog: new THREE.Color("#0a1424"),
    color: new THREE.Color("#123a5c"),
    rim: new THREE.Color("#b9c4d8"),
    emissive: new THREE.Color("#8a5cf6"),
    accent: new THREE.Color("#2ee6d6"),
    plankton: new THREE.Color("#b9c4d8"),
    snow: new THREE.Color("#f5efe6"),
    godray: new THREE.Color("#b9c4d8"),
    hueShift: 0.62,
  },
};
