import type { Vitals } from "../types";

// Autonomous metabolism. energy regenerates slowly; interaction spends a little.
// curiosity rises with novelty, decays when calm. bond accrues with gentle interaction.

export interface MetabolismParams {
  dt: number;
  stimulation: number; // 0..1 current stimulation (motion+audio+proximity)
  stroking: number; // 0..1 gentle stroking
  resting: boolean; // mood == resting
  idleSeconds: number;
}

export function initialVitals(): Vitals {
  return { energy: 0.62, curiosity: 0.45, bond: 0.3 };
}

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

export function stepMetabolism(v: Vitals, p: MetabolismParams): Vitals {
  const { dt, stimulation, stroking, resting, idleSeconds } = p;

  // energy: regenerate slowly, drain with stimulation, recover when resting/idle
  let energy = v.energy;
  const regen = resting ? 0.02 : 0.012;
  energy += regen * dt;
  energy -= 0.03 * stimulation * dt;
  if (idleSeconds > 3) energy += 0.01 * dt;
  energy = clamp(energy);

  // curiosity: rises with stimulation, decays toward baseline when calm
  let curiosity = v.curiosity;
  curiosity += (stimulation * 0.5 - (curiosity - 0.4) * 0.15) * dt;
  if (idleSeconds > 5) curiosity -= 0.02 * dt;
  curiosity = clamp(curiosity);

  // bond: accrues with gentle stroking + calm proximity, slowly decays when neglected
  let bond = v.bond;
  bond += stroking * 0.06 * dt;
  bond += (idleSeconds < 8 ? 0.002 : -0.004) * dt;
  bond = clamp(bond);

  return { energy, curiosity, bond };
}

// gentle stroke detection: slow pointer movement near surface, not a fast strike
export function isGentleStroke(speed: number, proximity: number): boolean {
  return proximity > 0.25 && speed > 0.002 && speed < 0.35;
}

export function isFastStrike(speed: number, proximity: number): boolean {
  return speed > 1.1 && proximity > 0.15;
}
