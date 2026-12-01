import type { Mood, Vitals } from "../types";

// Mood FSM with hysteresis so moods never flicker.
// Transitions require entering threshold; leaving requires a lower (hysteresis) threshold.

export interface MoodInput {
  vitals: Vitals;
  motion: number; // 0..1 from vision
  onset: number; // 0..1 audio onset
  strokeRate: number; // 0..1 recent gentle stroking
  proximity: number; // 0..1 pointer near
  startleImpulse: boolean; // clap or fast strike this tick
  humSustained: boolean; // sustained hum
  idleSeconds: number; // time since last interaction
}

export interface MoodState {
  mood: Mood;
  enteredAt: number; // seconds
  lockUntil: number; // seconds, minimum dwell
}

const MIN_DWELL = 0.45; // seconds in a mood before leaving (anti-flicker)
const HYST = 0.08; // hysteresis band

export function initialMood(now = 0): MoodState {
  return { mood: "drifting", enteredAt: now, lockUntil: now + MIN_DWELL };
}

export function stepMood(state: MoodState, input: MoodInput, now: number, calm = false): MoodState {
  const dwell = calm ? MIN_DWELL * 2 : MIN_DWELL;
  if (now < state.lockUntil) return state;

  const { vitals, motion, onset, strokeRate, proximity, startleImpulse, humSustained, idleSeconds } =
    input;

  let next: Mood = state.mood;

  // startled has highest priority; brief; returns to drifting
  if (state.mood === "startled") {
    if (now - state.enteredAt > 0.9) next = "drifting";
  } else if (startleImpulse || onset > 0.8 + HYST || motion > 0.85 + HYST) {
    next = "startled";
  } else if (humSustained || strokeRate > 0.55 || vitals.bond > 0.7 + HYST) {
    // sustained hum soothes; stroking and bond soothe
    if (state.mood !== "delighted" && (strokeRate > 0.55 || humSustained)) next = "delighted";
    else if (vitals.bond > 0.7 + HYST && state.mood !== "delighted") next = "resting";
  }

  // resting when energy low or idle long
  if (next === state.mood || next === "drifting") {
    if (vitals.energy < 0.22 - HYST || (idleSeconds > 12 && vitals.energy < 0.5)) {
      next = "resting";
    } else if (motion > 0.25 + HYST || proximity > 0.4 + HYST || vitals.curiosity > 0.6 + HYST) {
      next = "curious";
    } else if (state.mood === "resting" && vitals.energy > 0.3 + HYST && idleSeconds < 4) {
      next = "drifting";
    } else if (state.mood === "curious" && motion < 0.2 - HYST && proximity < 0.3 - HYST) {
      next = "drifting";
    } else if (state.mood === "delighted" && strokeRate < 0.3 - HYST && !humSustained) {
      next = vitals.bond > 0.6 ? "resting" : "drifting";
    }
  }

  if (next !== state.mood) {
    return { mood: next, enteredAt: now, lockUntil: now + dwell };
  }
  return state;
}

export function moodLabel(mood: Mood): string {
  return mood;
}
