import { useStore } from "../store";

const MOOD_COLORS: Record<string, string> = {
  drifting: "text-cyan",
  curious: "text-violet",
  delighted: "text-magenta",
  startled: "text-coral",
  resting: "text-amber",
};

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="min-w-[88px] flex-1">
      <div className="mb-1 flex justify-between text-[10px] uppercase tracking-wider text-cool-dim">
        <span>{label}</span>
        <span className="font-mono text-warm-dim">{pct}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-abyss-3">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%`, transition: "width 0.2s var(--ease-calm)" }} />
      </div>
    </div>
  );
}

export default function HUD() {
  const mood = useStore((s) => s.mood);
  const vitals = useStore((s) => s.vitals);
  const name = useStore((s) => s.genome.name);

  return (
    <aside
      className="hue-drift pointer-events-none absolute left-3 top-14 z-20 w-[min(86vw,260px)] rounded-xl border border-violet-dim/40 bg-scrim-soft p-3 backdrop-blur-md sm:left-4"
      aria-label="Vitals"
    >
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wide text-warm">{name}</span>
        <span className={`font-mono text-xs uppercase tracking-wider ${MOOD_COLORS[mood] ?? "text-cyan"}`} role="status" aria-live="polite">
          {mood}
        </span>
      </div>
      <div className="flex gap-2">
        <Bar label="energy" value={vitals.energy} color="bg-cyan" />
        <Bar label="curiosity" value={vitals.curiosity} color="bg-violet" />
        <Bar label="bond" value={vitals.bond} color="bg-magenta" />
      </div>
    </aside>
  );
}
