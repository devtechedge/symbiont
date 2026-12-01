import { useStore } from "../store";

export default function DevOverlay() {
  const fps = useStore((s) => s.fps);
  const drawCalls = useStore((s) => s.drawCalls);
  const bands = useStore((s) => s.bands);
  const mood = useStore((s) => s.mood);
  const vitals = useStore((s) => s.vitals);
  const proximity = useStore((s) => s.proximity);
  const roomLuminance = useStore((s) => s.roomLuminance);
  const quality = useStore((s) => s.genome.quality);

  return (
    <aside className="absolute right-3 top-14 z-30 w-[min(86vw,240px)] rounded-xl border border-magenta-dim/40 bg-abyss-1/90 p-3 font-mono text-[11px] text-warm shadow-lg backdrop-blur-md" aria-label="Developer overlay">
      <div className="mb-2 text-xs uppercase tracking-wider text-magenta">dev overlay (d)</div>
      <Row k="fps" v={fps} />
      <Row k="draw calls" v={drawCalls} />
      <Row k="FSM" v={mood} />
      <Row k="energy" v={vitals.energy.toFixed(2)} />
      <Row k="curiosity" v={vitals.curiosity.toFixed(2)} />
      <Row k="bond" v={vitals.bond.toFixed(2)} />
      <Row k="bass" v={bands.bass.toFixed(2)} />
      <Row k="mid" v={bands.mid.toFixed(2)} />
      <Row k="treble" v={bands.treble.toFixed(2)} />
      <Row k="level" v={bands.level.toFixed(2)} />
      <Row k="proximity" v={proximity.toFixed(2)} />
      <Row k="room light" v={roomLuminance.toFixed(2)} />
      <Row k="quality" v={quality} />
    </aside>
  );
}

function Row({ k, v }: { k: string; v: string | number }) {
  return (
    <div className="flex justify-between border-b border-abyss-3/60 py-0.5 last:border-0">
      <span className="text-cool-dim">{k}</span>
      <span>{v}</span>
    </div>
  );
}
