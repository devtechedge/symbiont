import { useStore } from "../store";
import { SimplexNoise } from "../creature/noise";
import type { RendererHandle } from "./renderer";

// Genuine animated 2D-canvas fallback creature when WebGL is unavailable. Never an error screen.
export function createFallback2D(canvas: HTMLCanvasElement, host: HTMLElement): RendererHandle {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    // last resort: still not an error screen
    return { dispose() {}, snapshotPng: () => "", setPaused() {} };
  }
  const noise = new SimplexNoise(99);
  let raf = 0;
  let paused = false;
  let disposed = false;
  let lastFpsT = performance.now();
  let w = 0;
  let h = 0;
  const start = performance.now();

  function resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = host.clientWidth || 1;
    h = host.clientHeight || 1;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  function draw(now: number): void {
    if (disposed) return;
    raf = requestAnimationFrame(draw);
    if (paused) return;
    const store = useStore.getState();
    const t = (now - start) / 1000;
    const g = store.genome;
    const calm = store.calm || store.reducedMotion;
    const speed = calm ? 0.4 : 1;
    const breathRate = g.breathRate * speed;
    const breath = Math.sin(t * breathRate * Math.PI * 2) * 0.5 + 0.5;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.16 * g.scale * (1 + breath * 0.08);
    const glow = g.glow * (0.6 + 0.4 * breath + store.bands.level * 0.3);
    const proximity = store.proximity;

    // background
    const bg = ctx!.createRadialGradient(cx, cy, radius, cx, cy, Math.max(w, h));
    bg.addColorStop(0, "#0a1424");
    bg.addColorStop(1, "#04060c");
    ctx!.fillStyle = bg;
    ctx!.fillRect(0, 0, w, h);

    // godrays
    ctx!.save();
    ctx!.globalCompositeOperation = "lighter";
    for (let i = 0; i < 4; i++) {
      const gx = (i + 0.5) * (w / 4);
      const grad = ctx!.createLinearGradient(gx, 0, cx + (gx - cx) * 0.4, h);
      grad.addColorStop(0, "rgba(138,92,246,0.05)");
      grad.addColorStop(1, "rgba(138,92,246,0)");
      ctx!.fillStyle = grad;
      ctx!.beginPath();
      ctx!.moveTo(gx - 30, 0);
      ctx!.lineTo(gx + 30, 0);
      ctx!.lineTo(cx + (gx - cx) * 0.4 + 60, h);
      ctx!.lineTo(cx + (gx - cx) * 0.4 - 60, h);
      ctx!.closePath();
      ctx!.fill();
    }
    ctx!.restore();

    // tentacles verlet-ish smooth curves
    const count = g.tentacleCount;
    ctx!.save();
    ctx!.lineCap = "round";
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + t * 0.05 * speed;
      const baseX = cx + Math.cos(a) * radius * 0.5;
      const baseY = cy + radius * 0.5;
      const len = radius * 1.6;
      const sway = noise.fbm(i * 0.7, t * 0.3, 0, 2) * 18;
      const reach = proximity * 20;
      ctx!.strokeStyle = `rgba(46,230,214,${0.5 + 0.2 * breath})`;
      ctx!.lineWidth = Math.max(1.5, radius * 0.04);
      ctx!.beginPath();
      ctx!.moveTo(baseX, baseY);
      const segs = 12;
      for (let s = 1; s <= segs; s++) {
        const k = s / segs;
        const nx = noise.fbm(i + k, t * 0.4, 0, 2) * 10 * k;
        ctx!.lineTo(baseX + sway * k + nx + reach * k, baseY + len * k);
      }
      ctx!.stroke();
    }
    ctx!.restore();

    // bell glow
    ctx!.save();
    ctx!.globalCompositeOperation = "lighter";
    const halo = ctx!.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 2.2);
    halo.addColorStop(0, `rgba(46,230,214,${0.5 * glow})`);
    halo.addColorStop(0.5, `rgba(138,92,246,${0.25 * glow})`);
    halo.addColorStop(1, "rgba(255,46,136,0)");
    ctx!.fillStyle = halo;
    ctx!.beginPath();
    ctx!.arc(cx, cy, radius * 2.2, 0, Math.PI * 2);
    ctx!.fill();
    ctx!.restore();

    // bell body
    const body = ctx!.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.1, cx, cy, radius);
    body.addColorStop(0, "#7ff7ff");
    body.addColorStop(0.5, "#1a9a90");
    body.addColorStop(1, "#0e3a5c");
    ctx!.fillStyle = body;
    ctx!.beginPath();
    ctx!.ellipse(cx, cy, radius, radius * (0.85 + breath * 0.1), 0, 0, Math.PI * 2);
    ctx!.fill();
    // rim
    ctx!.strokeStyle = `rgba(127,247,255,${0.6 + 0.3 * breath})`;
    ctx!.lineWidth = 2;
    ctx!.stroke();

    // marine snow + plankton specks
    ctx!.fillStyle = "rgba(185,196,216,0.5)";
    for (let i = 0; i < 60; i++) {
      const sx = (i * 97 % 100) / 100 * w;
      const sy = ((i * 53 % 100) / 100 * h + t * 12 * speed) % h;
      ctx!.fillRect(sx, sy, 1.5, 1.5);
    }

    // update store minimal
    useStore.getState().setDrawCalls(0);
    const dtF = Math.max(0.001, (now - lastFpsT) / 1000);
    useStore.getState().setFps(Math.round(1 / dtF));
    lastFpsT = now;
  }
  raf = requestAnimationFrame(draw);

  return {
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
    snapshotPng() {
      return canvas.toDataURL("image/png");
    },
    setPaused(p: boolean) {
      paused = p;
    },
  };
}
