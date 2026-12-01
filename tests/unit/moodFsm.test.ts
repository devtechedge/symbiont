import { describe, expect, it } from "vitest";
import { initialMood, stepMood, type MoodInput } from "../../src/creature/moodFsm";
import type { Vitals } from "../../src/types";

const calm: Vitals = { energy: 0.6, curiosity: 0.4, bond: 0.3 };
function input(over: Partial<MoodInput> = {}): MoodInput {
  return {
    vitals: calm,
    motion: 0,
    onset: 0,
    strokeRate: 0,
    proximity: 0,
    startleImpulse: false,
    humSustained: false,
    idleSeconds: 0,
    ...over,
  };
}

describe("mood FSM", () => {
  it("starts drifting", () => {
    expect(initialMood(0).mood).toBe("drifting");
  });

  it("becomes startled on startle impulse", () => {
    const s = stepMood(initialMood(0), input({ startleImpulse: true }), 1);
    expect(s.mood).toBe("startled");
  });

  it("becomes startled on strong onset above threshold with hysteresis", () => {
    const s = stepMood(initialMood(0), input({ onset: 0.95 }), 1);
    expect(s.mood).toBe("startled");
  });

  it("does not flicker before minimum dwell", () => {
    let s = stepMood(initialMood(0), input({ startleImpulse: true }), 1);
    expect(s.mood).toBe("startled");
    s = stepMood(s, input({ idleSeconds: 100 }), 1.1); // within dwell
    expect(s.mood).toBe("startled");
  });

  it("returns from startled to drifting after duration", () => {
    let s = stepMood(initialMood(0), input({ startleImpulse: true }), 1);
    s = stepMood(s, input(), 2.5);
    expect(s.mood).toBe("drifting");
  });

  it("becomes curious with motion above threshold", () => {
    const s = stepMood(initialMood(0), input({ motion: 0.5 }), 1);
    expect(s.mood).toBe("curious");
  });

  it("becomes curious with proximity", () => {
    const s = stepMood(initialMood(0), input({ proximity: 0.6 }), 1);
    expect(s.mood).toBe("curious");
  });

  it("leaves curious with hysteresis when motion drops", () => {
    let s = stepMood(initialMood(0), input({ motion: 0.5 }), 1);
    expect(s.mood).toBe("curious");
    s = stepMood(s, input({ motion: 0.05 }), 2);
    expect(s.mood).toBe("drifting");
  });

  it("does not enter curious on tiny motion (hysteresis band)", () => {
    const s = stepMood(initialMood(0), input({ motion: 0.2 }), 1);
    expect(s.mood).toBe("drifting");
  });

  it("becomes delighted when stroking", () => {
    const s = stepMood(initialMood(0), input({ strokeRate: 0.7 }), 1);
    expect(s.mood).toBe("delighted");
  });

  it("sustained hum soothes toward delighted", () => {
    const s = stepMood(initialMood(0), input({ humSustained: true }), 1);
    expect(["delighted", "resting"]).toContain(s.mood);
  });

  it("resting when energy low", () => {
    const s = stepMood(initialMood(0), input({ vitals: { energy: 0.1, curiosity: 0.3, bond: 0.3 } }), 1);
    expect(s.mood).toBe("resting");
  });

  it("resting when idle long and energy not full", () => {
    const s = stepMood(initialMood(0), input({ idleSeconds: 20, vitals: { energy: 0.4, curiosity: 0.3, bond: 0.3 } }), 1);
    expect(s.mood).toBe("resting");
  });

  it("calm mode increases dwell", () => {
    const s = stepMood(initialMood(0), input({ startleImpulse: true }), 1, true);
    expect(s.lockUntil - s.enteredAt).toBeGreaterThan(0.45);
  });

  it("startled has priority over curious", () => {
    const s = stepMood(initialMood(0), input({ motion: 0.9, startleImpulse: true }), 1);
    expect(s.mood).toBe("startled");
  });

  it("high bond can settle to resting", () => {
    const s = stepMood(initialMood(0), input({ vitals: { energy: 0.6, curiosity: 0.3, bond: 0.9 } }), 1);
    expect(["resting", "delighted"]).toContain(s.mood);
  });
});
