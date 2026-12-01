import { describe, expect, it } from "vitest";
import { initialVitals, isFastStrike, isGentleStroke, stepMetabolism } from "../../src/creature/metabolism";

describe("metabolism", () => {
  it("starts with energy + curiosity + bond", () => {
    const v = initialVitals();
    expect(v.energy).toBeGreaterThan(0);
    expect(v.curiosity).toBeGreaterThan(0);
    expect(v.bond).toBeGreaterThan(0);
  });

  it("energy regenerates over time", () => {
    const v = stepMetabolism({ energy: 0.5, curiosity: 0.4, bond: 0.3 }, { dt: 1, stimulation: 0, stroking: 0, resting: true, idleSeconds: 5 });
    expect(v.energy).toBeGreaterThan(0.5);
  });

  it("stimulation drains energy", () => {
    const v = stepMetabolism({ energy: 0.6, curiosity: 0.4, bond: 0.3 }, { dt: 1, stimulation: 1, stroking: 0, resting: false, idleSeconds: 0 });
    expect(v.energy).toBeLessThan(0.6);
  });

  it("clamps to 0..1", () => {
    const v = stepMetabolism({ energy: 1, curiosity: 1, bond: 1 }, { dt: 100, stimulation: 1, stroking: 1, resting: false, idleSeconds: 0 });
    expect(v.energy).toBeLessThanOrEqual(1);
    expect(v.bond).toBeLessThanOrEqual(1);
    const v2 = stepMetabolism({ energy: 0, curiosity: 0, bond: 0 }, { dt: 100, stimulation: 1, stroking: 0, resting: false, idleSeconds: 100 });
    expect(v2.energy).toBeGreaterThanOrEqual(0);
  });

  it("stroking raises bond", () => {
    const v = stepMetabolism({ energy: 0.5, curiosity: 0.4, bond: 0.3 }, { dt: 1, stimulation: 0, stroking: 1, resting: false, idleSeconds: 0 });
    expect(v.bond).toBeGreaterThan(0.3);
  });

  it("curiosity rises with stimulation", () => {
    const v = stepMetabolism({ energy: 0.5, curiosity: 0.3, bond: 0.3 }, { dt: 1, stimulation: 1, stroking: 0, resting: false, idleSeconds: 0 });
    expect(v.curiosity).toBeGreaterThan(0.3);
  });

  it("isGentleStroke: slow nearby, not fast strike", () => {
    expect(isGentleStroke(0.1, 0.5)).toBe(true);
    expect(isGentleStroke(5, 0.5)).toBe(false);
    expect(isGentleStroke(0.1, 0.0)).toBe(false);
  });

  it("isFastStrike", () => {
    expect(isFastStrike(2, 0.5)).toBe(true);
    expect(isFastStrike(0.1, 0.5)).toBe(false);
    expect(isFastStrike(2, 0.0)).toBe(false);
  });
});
