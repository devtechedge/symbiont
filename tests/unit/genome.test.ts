import { describe, expect, it } from "vitest";
import { defaultGenome, genomeFromSeed, randomGenome } from "../../src/creature/genome";
import { mulberry32 } from "../../src/creature/rng";

describe("genome", () => {
  it("mulberry32 deterministic", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = [a(), a(), a()];
    const seqB = [b(), b(), b()];
    expect(seqA).toEqual(seqB);
  });

  it("mulberry32 in 0..1", () => {
    const r = mulberry32(7);
    for (let i = 0; i < 100; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("same seed reproduces exact creature", () => {
    const a = genomeFromSeed(123456, "X");
    const b = genomeFromSeed(123456, "X");
    expect(a).toEqual(b);
  });

  it("different seeds differ", () => {
    const a = genomeFromSeed(1, "X");
    const b = genomeFromSeed(2, "X");
    expect(a).not.toEqual(b);
  });

  it("tentacle count within 4..12", () => {
    for (let s = 0; s < 50; s++) {
      const g = randomGenome(s, "n");
      expect(g.tentacleCount).toBeGreaterThanOrEqual(4);
      expect(g.tentacleCount).toBeLessThanOrEqual(12);
    }
  });

  it("glow/bloom/current in range", () => {
    const g = randomGenome(99, "n");
    expect(g.glow).toBeGreaterThanOrEqual(0);
    expect(g.bloom).toBeLessThanOrEqual(1);
    expect(g.currentStrength).toBeGreaterThanOrEqual(0);
    expect(g.hue).toBeGreaterThanOrEqual(0);
    expect(g.hue).toBeLessThanOrEqual(1);
  });

  it("defaultGenome sane", () => {
    const g = defaultGenome();
    expect(g.tentacleCount).toBe(8);
    expect(g.biome).toBe("Abyss");
    expect(g.quality).toBe("balanced");
  });
});
