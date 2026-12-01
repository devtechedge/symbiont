import { describe, expect, it } from "vitest";
import { QUALITY } from "../../src/render/quality";

describe("quality tiers", () => {
  it("cinematic has bloom + godrays + most plankton", () => {
    expect(QUALITY.cinematic.bloom).toBe(true);
    expect(QUALITY.cinematic.godrays).toBe(true);
    expect(QUALITY.cinematic.planktonCount).toBeGreaterThan(QUALITY.battery.planktonCount);
  });

  it("battery disables bloom + godrays", () => {
    expect(QUALITY.battery.bloom).toBe(false);
    expect(QUALITY.battery.godrays).toBe(false);
  });

  it("DPR caps <=2 desktop, <=1.5 mobile", () => {
    for (const q of Object.values(QUALITY)) {
      expect(q.dprCap).toBeLessThanOrEqual(2);
      expect(q.dprCapMobile).toBeLessThanOrEqual(1.5);
    }
  });

  it("all tiers defined", () => {
    expect(Object.keys(QUALITY).sort()).toEqual(["balanced", "battery", "cinematic"]);
  });
});
