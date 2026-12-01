import { beforeEach, describe, expect, it } from "vitest";
import { clearPersisted, loadPersisted, readSeedFromUrl, savePersisted, shareUrl } from "../../src/persistence/storage";
import { defaultGenome } from "../../src/creature/genome";

describe("persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("save + load roundtrip", () => {
    savePersisted({ name: "Lumen", bond: 0.8 });
    const p = loadPersisted();
    expect(p.name).toBe("Lumen");
    expect(p.bond).toBeCloseTo(0.8, 5);
  });

  it("merge patch preserves other keys", () => {
    savePersisted({ name: "A", visits: 1 });
    savePersisted({ bond: 0.5 });
    const p = loadPersisted();
    expect(p.name).toBe("A");
    expect(p.visits).toBe(1);
    expect(p.bond).toBeCloseTo(0.5, 5);
  });

  it("clear removes", () => {
    savePersisted({ name: "X" });
    clearPersisted();
    expect(loadPersisted()).toEqual({});
  });

  it("readSeedFromUrl parses numeric seed", () => {
    window.history.replaceState(null, "", "/?seed=12345");
    expect(readSeedFromUrl()).toBe(12345);
  });

  it("readSeedFromUrl null when absent/invalid", () => {
    expect(readSeedFromUrl()).toBeNull();
    window.history.replaceState(null, "", "/?seed=abc");
    expect(readSeedFromUrl()).toBeNull();
  });

  it("shareUrl includes seed", () => {
    const g = { ...defaultGenome(), seed: 999 };
    expect(shareUrl(g)).toMatch(/seed=999/);
  });

  it("corrupt storage returns empty", () => {
    window.localStorage.setItem("symbiont.v1", "{not json");
    expect(loadPersisted()).toEqual({});
  });
});
