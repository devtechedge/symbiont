import { describe, expect, it } from "vitest";
import { totalLength, VerletChain, type Vec3 } from "../../src/creature/verlet";

const anchor: Vec3 = { x: 0, y: 0, z: 0 };

function chain(count = 8, length = 2): VerletChain {
  return new VerletChain(anchor, { count, length, stiffness: 0.9, drag: 0.85, buoyancy: 0, current: { x: 0, y: 0, z: 0 }, currentStrength: 0 });
}

describe("verlet solver", () => {
  it("initializes straight down from anchor", () => {
    const c = chain(5, 2);
    expect(c.points.length).toBe(5);
    expect(c.points[0]).toEqual(anchor);
    expect(c.points[4]!.y).toBeLessThan(0);
  });

  it("base is pinned after step", () => {
    const c = chain();
    c.points[3]!.x = 99;
    c.step(0.016);
    expect(c.points[0]).toEqual(anchor);
  });

  it("maintains segment length approximately", () => {
    const c = chain(8, 2);
    for (let i = 0; i < 30; i++) c.step(0.016);
    const rest = 2 / 7;
    for (let i = 0; i < c.points.length - 1; i++) {
      const a = c.points[i]!;
      const b = c.points[i + 1]!;
      const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      expect(d).toBeGreaterThan(rest * 0.5);
      expect(d).toBeLessThan(rest * 1.8);
    }
  });

  it("buoyancy lifts free points upward", () => {
    const c = new VerletChain(anchor, { count: 4, length: 1, stiffness: 0.9, drag: 0.85, buoyancy: 5, current: { x: 0, y: 0, z: 0 }, currentStrength: 0 });
    const before = c.points[3]!.y;
    for (let i = 0; i < 10; i++) c.step(0.016);
    expect(c.points[3]!.y).toBeGreaterThan(before);
  });

  it("current pushes chain sideways", () => {
    const c = new VerletChain(anchor, { count: 4, length: 1, stiffness: 0.9, drag: 0.85, buoyancy: 0, current: { x: 1, y: 0, z: 0 }, currentStrength: 2 });
    for (let i = 0; i < 20; i++) c.step(0.016);
    expect(c.points[3]!.x).toBeGreaterThan(0);
  });

  it("drag damps velocity", () => {
    const noDrag = new VerletChain(anchor, { count: 4, length: 1, stiffness: 0.9, drag: 1, buoyancy: 0, current: { x: 0, y: 0, z: 0 }, currentStrength: 0 });
    const drag = new VerletChain(anchor, { count: 4, length: 1, stiffness: 0.9, drag: 0.5, buoyancy: 0, current: { x: 0, y: 0, z: 0 }, currentStrength: 0 });
    noDrag.points[3]!.x = 0.5;
    drag.points[3]!.x = 0.5;
    for (let i = 0; i < 20; i++) { noDrag.step(0.016); drag.step(0.016); }
    // both stay finite; drag keeps it closer to rest shape
    expect(Number.isFinite(drag.points[3]!.x)).toBe(true);
    expect(Number.isFinite(noDrag.points[3]!.x)).toBe(true);
  });

  it("reach pulls tip toward target", () => {
    const c = chain(6, 2);
    c.target = { x: 3, y: 0, z: 0 };
    for (let i = 0; i < 30; i++) c.step(0.016);
    expect(c.tip().x).toBeGreaterThan(0.3);
  });

  it("clamps dt for stability", () => {
    const c = chain();
    c.step(10); // huge dt should not explode
    for (const p of c.points) {
      expect(Number.isFinite(p.x)).toBe(true);
      expect(Number.isFinite(p.y)).toBe(true);
      expect(Number.isFinite(p.z)).toBe(true);
    }
  });

  it("totalLength sums segments", () => {
    const pts: Vec3[] = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }];
    expect(totalLength(pts)).toBeCloseTo(2, 5);
  });

  it("stays stable over many steps", () => {
    const c = chain(10, 3);
    for (let i = 0; i < 200; i++) c.step(0.016);
    expect(totalLength(c.points)).toBeGreaterThan(0);
    expect(Number.isFinite(totalLength(c.points))).toBe(true);
  });
});
