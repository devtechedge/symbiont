import { describe, expect, it } from "vitest";
import { layeredNoise, SimplexNoise } from "../../src/creature/noise";

describe("simplex noise", () => {
  it("deterministic for same seed", () => {
    const a = new SimplexNoise(5);
    const b = new SimplexNoise(5);
    expect(a.noise3(1, 2, 3)).toBe(b.noise3(1, 2, 3));
  });

  it("different seeds differ", () => {
    const a = new SimplexNoise(1);
    const b = new SimplexNoise(2);
    expect(a.noise3(1.3, 2.7, 3.1)).not.toBe(b.noise3(1.3, 2.7, 3.1));
  });

  it("output roughly -1..1", () => {
    const n = new SimplexNoise(3);
    for (let i = 0; i < 100; i++) {
      const v = n.noise3(i * 0.3, i * 0.7, i * 0.11);
      expect(v).toBeGreaterThanOrEqual(-1.5);
      expect(v).toBeLessThanOrEqual(1.5);
    }
  });

  it("fbm layered output finite", () => {
    const n = new SimplexNoise(4);
    expect(Number.isFinite(n.fbm(1, 2, 3, 4))).toBe(true);
  });

  it("layeredNoise never loops exactly (nonzero variance over time)", () => {
    const n = new SimplexNoise(8);
    const samples = Array.from({ length: 64 }, (_, i) => layeredNoise(n, 0, 0, 0, i * 0.5));
    const uniq = new Set(samples.map((v) => v.toFixed(4)));
    expect(uniq.size).toBeGreaterThan(8);
  });
});
