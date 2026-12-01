import { describe, expect, it } from "vitest";
import { BIOME_PALETTES } from "../../src/render/biome";
import { BIOMES } from "../../src/types";

describe("biomes", () => {
  it("all biomes have palette", () => {
    for (const b of BIOMES) expect(BIOME_PALETTES[b]).toBeDefined();
  });

  it("Vent warm, Glacier cool, Abyss cyan", () => {
    expect(BIOME_PALETTES.Vent.rim.getHexString()).toBe("ffb454");
    expect(BIOME_PALETTES.Glacier.rim.getHexString()).toBe("b9c4d8");
    expect(BIOME_PALETTES.Abyss.rim.getHexString()).toBe("2ee6d6");
  });
});
