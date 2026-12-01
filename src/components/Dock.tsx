import { useState } from "react";
import { useStore } from "../store";
import { BIOMES, type Biome, type Quality } from "../types";
import { defaultGenome, randomGenome } from "../creature/genome";
import { randomSeed } from "../creature/rng";
import { shareUrl } from "../persistence/storage";
import { takeSnapshot } from "../render/snapshot";
import { audio } from "../audio/engine";
import { startCamera, stopCamera } from "../senses/camera";
import { startMic, stopMic, setMicSensitivity } from "../senses/mic";
import { startTilt, stopTilt, vibrate } from "../senses/tilt";
import Privacy from "./Privacy";
import { ErrorBoundary } from "./ErrorBoundary";

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  const id = `ctl-${label.replace(/\s+/g, "-")}`;
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 flex justify-between text-[11px] text-cool-dim">
        <span>{label}</span>
        <span className="font-mono text-warm-dim">{format ? format(value) : value.toFixed(2)}</span>
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-abyss-3 accent-cyan"
      />
    </label>
  );
}

export default function Dock() {
  const genome = useStore((s) => s.genome);
  const senses = useStore((s) => s.senses);
  const muted = useStore((s) => s.muted);
  const updateGenome = useStore((s) => s.updateGenome);
  const setGenome = useStore((s) => s.setGenome);
  const setName = useStore((s) => s.setName);
  const setBiome = useStore((s) => s.setBiome);
  const setQuality = useStore((s) => s.setQuality);
  const [shareMsg, setShareMsg] = useState("");
  const [open, setOpen] = useState(true);

  async function toggleSense(kind: "mic" | "camera" | "tilt"): Promise<void> {
    const s = useStore.getState();
    if (kind === "mic") {
      if (s.senses.mic) stopMic();
      else {
        const ok = await startMic(genome.micSensitivity);
        if (ok) { audio.chime("sense-on"); vibrate(10); }
      }
    } else if (kind === "camera") {
      if (s.senses.camera) stopCamera();
      else {
        const ok = await startCamera();
        if (ok) { audio.chime("sense-on"); vibrate(10); }
      }
    } else {
      if (s.senses.tilt) stopTilt();
      else {
        const ok = await startTilt();
        if (ok) { audio.chime("sense-on"); vibrate(10); }
      }
    }
    audio.chime("toggle");
  }

  function doSnapshot(): void {
    const url = takeSnapshot();
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = `symbiont-${genome.name}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    audio.chime("snapshot");
    vibrate([8, 30, 8]);
  }

  async function doShare(): Promise<void> {
    const url = shareUrl(genome);
    try {
      await navigator.clipboard?.writeText(url);
      setShareMsg("Genome URL copied. Seed " + genome.seed);
    } catch {
      setShareMsg(url);
    }
    audio.chime("randomize");
    window.history.replaceState(null, "", `?seed=${genome.seed}`);
    setTimeout(() => setShareMsg(""), 2500);
  }

  function doRandomize(): void {
    const seed = randomSeed();
    const g = randomGenome(seed, genome.name);
    setGenome(g);
    window.history.replaceState(null, "", `?seed=${seed}`);
    audio.chime("randomize");
    vibrate(12);
  }

  function doReset(): void {
    const g = { ...defaultGenome(), name: genome.name };
    setGenome(g);
    audio.chime("reset");
    vibrate(12);
  }

  return (
    <section
      className="absolute inset-x-0 bottom-0 z-30 mx-auto w-full max-w-5xl px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4"
      aria-label="Control dock"
    >
      <div className="rounded-t-2xl border border-violet-dim/40 bg-scrim backdrop-blur-lg">
        <div className="flex items-center justify-between gap-2 border-b border-abyss-3/60 px-3 py-2">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="text-xs font-semibold tracking-wide text-warm"
          >
            {open ? "Controls" : "Controls (tap to open)"}
          </button>
          <div className="flex flex-wrap items-center gap-1.5">
            <IconBtn label="Reset" onClick={doReset} />
            <IconBtn label="Randomize" onClick={doRandomize} />
            <IconBtn label="Share genome" onClick={() => void doShare()} />
            <IconBtn label="PNG snapshot" onClick={doSnapshot} />
          </div>
        </div>

        {open && (
          <div className="max-h-[46vh] overflow-y-auto p-3">
            <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[11px] text-cool-dim">Name</span>
                <input
                  type="text"
                  value={genome.name}
                  maxLength={32}
                  onChange={(e) => setName(e.target.value)}
                  aria-label="Name your organism"
                  className="w-full rounded-md border border-violet-dim/50 bg-abyss-1 px-2 py-1.5 text-sm text-warm outline-none focus-visible:border-cyan"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-cool-dim">Biome</span>
                  <select
                    value={genome.biome}
                    onChange={(e) => { setBiome(e.target.value as Biome); audio.chime("toggle"); }}
                    aria-label="Biome palette"
                    className="w-full rounded-md border border-violet-dim/50 bg-abyss-1 px-2 py-1.5 text-sm text-warm"
                  >
                    {BIOMES.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-cool-dim">Quality</span>
                  <select
                    value={genome.quality}
                    onChange={(e) => { setQuality(e.target.value as Quality); audio.chime("toggle"); }}
                    aria-label="Quality tier"
                    className="w-full rounded-md border border-violet-dim/50 bg-abyss-1 px-2 py-1.5 text-sm text-warm"
                  >
                    <option value="cinematic">cinematic</option>
                    <option value="balanced">balanced</option>
                    <option value="battery">battery</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
              <Slider label="Glow" value={genome.glow} min={0} max={1.5} step={0.01} onChange={(v) => updateGenome({ glow: v })} />
              <Slider label="Bloom" value={genome.bloom} min={0} max={1} step={0.01} onChange={(v) => updateGenome({ bloom: v })} />
              <Slider label="Tentacle count" value={genome.tentacleCount} min={3} max={14} step={1} onChange={(v) => updateGenome({ tentacleCount: Math.round(v) })} format={(v) => String(Math.round(v))} />
              <Slider label="Breath rate" value={genome.breathRate} min={0.05} max={0.6} step={0.01} onChange={(v) => updateGenome({ breathRate: v })} />
              <Slider label="Current strength" value={genome.currentStrength} min={0} max={1} step={0.01} onChange={(v) => updateGenome({ currentStrength: v })} />
              <Slider label="Plankton density" value={genome.planktonDensity} min={0} max={1} step={0.01} onChange={(v) => updateGenome({ planktonDensity: v })} />
              <Slider label="Mic sensitivity" value={genome.micSensitivity} min={0} max={1} step={0.01} onChange={(v) => { updateGenome({ micSensitivity: v }); setMicSensitivity(v); }} />
              <Slider label="Camera sensitivity" value={genome.cameraSensitivity} min={0} max={1} step={0.01} onChange={(v) => updateGenome({ cameraSensitivity: v })} />
            </div>

            {/* sense toggles with plain-language privacy + graceful denied states */}
            <div className="mt-4">
              <div className="mb-1.5 text-[11px] uppercase tracking-wider text-cool-dim">Senses</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <ErrorBoundary label="Microphone sense">
                  <SenseBtn
                    label="Microphone"
                    active={senses.mic}
                    denied={senses.micDenied}
                    activeCopy="Hearing. Claps startle, hums soothe. Local only."
                    inactiveCopy="React to sound. Nothing is recorded or sent."
                    deniedCopy="Mic blocked. Allow access in your browser to enable."
                    onClick={() => void toggleSense("mic")}
                  />
                </ErrorBoundary>
                <ErrorBoundary label="Camera sense">
                  <SenseBtn
                    label="Camera"
                    active={senses.camera}
                    denied={senses.cameraDenied}
                    activeCopy="Seeing motion. 64x48 local diff. Local only."
                    inactiveCopy="Turn toward movement. No frames leave your device."
                    deniedCopy="Camera blocked. Allow access in your browser to enable."
                    onClick={() => void toggleSense("camera")}
                  />
                </ErrorBoundary>
                <ErrorBoundary label="Tilt sense">
                  <SenseBtn
                    label="Tilt"
                    active={senses.tilt}
                    denied={senses.tiltDenied}
                    activeCopy="Tilting the current. iOS asks once."
                    inactiveCopy="Tilt your device to steer current."
                    deniedCopy="Tilt unavailable or blocked on this device."
                    onClick={() => void toggleSense("tilt")}
                  />
                </ErrorBoundary>
              </div>
            </div>

            {senses.camera && (
              <p className="mt-2 flex items-center gap-2 text-[11px] text-coral" role="status">
                <span className="h-2 w-2 animate-pulse rounded-full bg-coral" aria-hidden />
                Camera active. Processed locally. Nothing is recorded.
              </p>
            )}
            {senses.mic && (
              <p className="mt-2 flex items-center gap-2 text-[11px] text-amber" role="status">
                <span className="h-2 w-2 animate-pulse rounded-full bg-amber" aria-hidden />
                Microphone active. Processed locally. Nothing is recorded.
              </p>
            )}

            {shareMsg && <p className="mt-2 text-[11px] text-cyan" role="status">{shareMsg}</p>}
            {muted && <p className="mt-2 text-[11px] text-cool-dim">Sound muted. Top-bar toggle restores it.</p>}

            <div className="mt-3"><Privacy /></div>
          </div>
        )}
      </div>
    </section>
  );
}

function IconBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-md border border-cyan-dim/50 bg-cyan/10 px-2 py-1 text-[11px] font-medium text-cyan-bright transition hover:bg-cyan/20"
    >
      {label}
    </button>
  );
}

function SenseBtn({
  label,
  active,
  denied,
  activeCopy,
  inactiveCopy,
  deniedCopy,
  onClick,
}: {
  label: string;
  active: boolean;
  denied: boolean;
  activeCopy: string;
  inactiveCopy: string;
  deniedCopy: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "rounded-lg border p-2 text-left text-[11px] transition",
        denied ? "border-magenta-dim bg-magenta-dim/10 text-warm-dim" : active ? "border-cyan-dim bg-cyan/10 text-warm" : "border-violet-dim/40 bg-abyss-1/60 text-cool",
      ].join(" ")}
    >
      <span className="mb-1 block font-semibold text-warm">{label}</span>
      <span className="block leading-relaxed">{denied ? deniedCopy : active ? activeCopy : inactiveCopy}</span>
    </button>
  );
}
