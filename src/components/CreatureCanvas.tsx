import { useEffect, useRef } from "react";
import { createRenderer, type RendererHandle } from "../render/renderer";
import { createFallback2D } from "../render/fallback2d";
import { setSnapshotSource } from "../render/snapshot";
import { useStore } from "../store";

export default function CreatureCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    let handle: RendererHandle | null = null;
    let cancelled = false;

    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      "A living bioluminescent deep-sea organism named SYMBIONT. It breathes, drifts, reaches toward your cursor, and reacts to sound, movement, and touch. Use arrow keys to orbit, plus and minus to zoom.",
    );
    canvas.setAttribute("tabindex", "0");

    (async () => {
      try {
        const created = await createRenderer(canvas, host);
        if (cancelled) {
          created.dispose();
          return;
        }
        handle = created;
        setSnapshotSource(() => created.snapshotPng());
      } catch {
        if (cancelled) return;
        const fb = createFallback2D(canvas, host);
        handle = fb;
        setSnapshotSource(() => fb.snapshotPng());
      }
    })();

    return () => {
      cancelled = true;
      setSnapshotSource(null);
      handle?.dispose();
      handle = null;
    };
  }, []);

  const name = useStore((s) => s.genome.name);

  return (
    <div ref={hostRef} className="absolute inset-0">
      <canvas ref={canvasRef} className="block h-full w-full touch-none" aria-label={`SYMBIONT organism ${name}`} />
    </div>
  );
}
