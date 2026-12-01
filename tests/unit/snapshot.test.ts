import { afterEach, describe, expect, it } from "vitest";
import { setSnapshotSource, takeSnapshot } from "../../src/render/snapshot";

afterEach(() => setSnapshotSource(null));

describe("snapshot source", () => {
  it("empty when no source", () => {
    expect(takeSnapshot()).toBe("");
  });

  it("returns source png", () => {
    setSnapshotSource(() => "data:image/png;base64,xxx");
    expect(takeSnapshot()).toBe("data:image/png;base64,xxx");
  });
});
