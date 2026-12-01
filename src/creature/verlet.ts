// Verlet chain tentacle solver with buoyancy, drag, and current forces.
// Pure and deterministic; tested independently of Three.js.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface VerletChainParams {
  count: number;
  length: number; // total chain length
  stiffness: number; // 0..1 constraint retention
  drag: number; // velocity damping 0..1 (1 = no drag)
  buoyancy: number; // upward force
  current: Vec3; // ambient current
  currentStrength: number;
}

export class VerletChain {
  points: Vec3[];
  prev: Vec3[];
  rest: number;
  params: VerletChainParams;
  pinned: Vec3; // base attachment, updated each frame
  target: Vec3 | null = null; // reach target (cursor), null = none

  constructor(anchor: Vec3, params: VerletChainParams) {
    this.params = params;
    this.rest = params.length / Math.max(1, params.count - 1);
    this.pinned = { ...anchor };
    this.points = [];
    this.prev = [];
    for (let i = 0; i < params.count; i++) {
      const p: Vec3 = { x: anchor.x, y: anchor.y - i * this.rest, z: anchor.z };
      this.points.push({ ...p });
      this.prev.push({ ...p });
    }
  }

  setAnchor(a: Vec3): void {
    this.pinned = { ...a };
  }

  step(dt: number): void {
    const { drag, buoyancy, current, currentStrength, stiffness } = this.params;
    const dtc = Math.min(dt, 0.033); // clamp for stability
    // integrate
    for (let i = 1; i < this.points.length; i++) {
      const p = this.points[i]!;
      const prev = this.prev[i]!;
      const vx = (p.x - prev.x) * drag;
      const vy = (p.y - prev.y) * drag;
      const vz = (p.z - prev.z) * drag;
      this.prev[i] = { ...p };
      // buoyancy pushes up; current pushes sideways; reach pulls tip toward target
      const reach = this.target ? reachForce(p, this.target, i, this.points.length) : null;
      p.x += vx + current.x * currentStrength * dtc + (reach ? reach.x * dtc : 0);
      p.y += vy + buoyancy * dtc + current.y * currentStrength * dtc + (reach ? reach.y * dtc : 0);
      p.z += vz + current.z * currentStrength * dtc + (reach ? reach.z * dtc : 0);
    }
    // pin base
    this.points[0] = { ...this.pinned };
    this.prev[0] = { ...this.pinned };
    // satisfy distance constraints, iterate a few times
    const iters = 3;
    for (let k = 0; k < iters; k++) {
      for (let i = 0; i < this.points.length - 1; i++) {
        const a = this.points[i]!;
        const b = this.points[i + 1]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dy, dz) || 1e-6;
        const diff = (dist - this.rest) / dist;
        const w = i === 0 ? 0 : 0.5; // base pinned
        const moveA = w * diff * stiffness;
        const moveB = (1 - w) * diff * stiffness;
        if (i !== 0) {
          a.x += dx * moveA;
          a.y += dy * moveA;
          a.z += dz * moveA;
        }
        b.x -= dx * moveB;
        b.y -= dy * moveB;
        b.z -= dz * moveB;
      }
      this.points[0] = { ...this.pinned };
    }
  }

  tip(): Vec3 {
    return this.points[this.points.length - 1]!;
  }
}

function reachForce(p: Vec3, target: Vec3, i: number, n: number): Vec3 {
  // stronger pull toward target for outer points
  const k = (i / Math.max(1, n - 1)) * 0.9;
  return {
    x: (target.x - p.x) * k,
    y: (target.y - p.y) * k,
    z: (target.z - p.z) * k,
  };
}

export function totalLength(points: Vec3[]): number {
  let len = 0;
  for (let i = 0; i < points.length - 1; i++) {
    len += Math.hypot(points[i + 1]!.x - points[i]!.x, points[i + 1]!.y - points[i]!.y, points[i + 1]!.z - points[i]!.z);
  }
  return len;
}
