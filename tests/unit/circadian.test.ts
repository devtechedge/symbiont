import { describe, expect, it } from "vitest";
import { circadianTint } from "../../src/render/circadian";

describe("circadian tint", () => {
  it("night is cooler and dimmer than day", () => {
    const night = circadianTint(2);
    const day = circadianTint(13);
    expect(night.intensity).toBeLessThan(day.intensity);
    expect(night.warmth).toBeLessThan(day.warmth);
    expect(night.hueShift).toBeLessThan(day.hueShift);
  });

  it("wraps hour", () => {
    expect(circadianTint(26).hueShift).toBeCloseTo(circadianTint(2).hueShift, 5);
  });

  it("output in range", () => {
    for (let h = 0; h < 24; h++) {
      const c = circadianTint(h);
      expect(c.intensity).toBeGreaterThanOrEqual(0);
      expect(c.intensity).toBeLessThanOrEqual(1);
      expect(c.warmth).toBeGreaterThanOrEqual(0);
      expect(c.warmth).toBeLessThanOrEqual(1);
    }
  });
});
