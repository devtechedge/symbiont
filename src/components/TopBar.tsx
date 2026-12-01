import { useStore } from "../store";
import { audio } from "../audio/engine";

export default function TopBar() {
  const muted = useStore((s) => s.muted);
  const name = useStore((s) => s.genome.name);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 p-3 sm:p-4">
      <div className="rise-in flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-cyan shadow-[0_0_10px_#2ee6d6]" aria-hidden />
        <span className="text-sm font-semibold tracking-wide text-warm">SYMBIONT</span>
        <span className="hidden text-xs text-cool-dim sm:inline">{name}</span>
      </div>
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-pressed={theme === "light"}
          aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          className="rounded-full border border-violet-dim/50 bg-abyss-1/80 px-3 py-1.5 text-xs font-medium text-warm"
        >
          {theme === "dark" ? "Light" : "Dark"}
        </button>
        <button
          type="button"
          onClick={() => {
            const next = !muted;
            useStore.getState().setMuted(next);
            audio.setMuted(next);
            audio.chime(next ? "mute" : "unmute");
          }}
          aria-pressed={muted}
          aria-label={muted ? "Unmute all sound" : "Mute all sound"}
          className={[
            "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition",
            muted
              ? "border-magenta-dim bg-magenta-dim/20 text-warm"
              : "border-cyan-dim bg-cyan/10 text-cyan-bright",
          ].join(" ")}
        >
          <span aria-hidden>{muted ? "Muted" : "Sound on"}</span>
          <span className="rounded-full bg-abyss-1 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-cool">
            {muted ? "off" : "on"}
          </span>
        </button>
      </div>
    </header>
  );
}
