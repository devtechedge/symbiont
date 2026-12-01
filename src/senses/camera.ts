import { VISION_HEIGHT, VISION_WIDTH } from "../vision/frameDiff";
import { useStore } from "../store";
import type { VisionFrame } from "../types";

// Optional webcam sense. Downscale to 64x48, frame-diff in a Web Worker.
// No ML. No recording. No frame ever leaves the device. Visible indicator handled in UI.

let stream: MediaStream | null = null;
let video: HTMLVideoElement | null = null;
let canvas: HTMLCanvasElement | null = null;
let ctx2d: CanvasRenderingContext2D | null = null;
let worker: Worker | null = null;
let raf = 0;
let running = false;
let lastSent = 0;

export async function startCamera(): Promise<boolean> {
  const store = useStore.getState();
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: "user" },
      audio: false,
    });
  } catch {
    store.setSense("cameraDenied", true);
    store.setSense("camera", false);
    return false;
  }

  video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.srcObject = stream;
  await video.play().catch(() => {});

  canvas = document.createElement("canvas");
  canvas.width = VISION_WIDTH;
  canvas.height = VISION_HEIGHT;
  ctx2d = canvas.getContext("2d", { willReadFrequently: true });

  worker = new Worker(new URL("../workers/vision.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (ev: MessageEvent<{ type: string; frame?: VisionFrame }>) => {
    if (ev.data.type !== "vision" || !ev.data.frame) return;
    const f = ev.data.frame;
    const s = useStore.getState();
    s.setVision(f);
    s.setMotion(Math.max(f.motion, s.motion));
    s.setRoomLuminance(f.meanLuminance);
  };

  running = true;
  store.setSense("cameraDenied", false);
  store.setSense("camera", true);
  loop();
  return true;
}

function loop(): void {
  if (!running) return;
  raf = requestAnimationFrame(loop);
  const now = performance.now();
  if (now - lastSent < 1000 / 30) return; // ~30fps downscaled diff
  lastSent = now;
  if (!video || !canvas || !ctx2d || !worker || video.readyState < 2) return;
  ctx2d.drawImage(video, 0, 0, VISION_WIDTH, VISION_HEIGHT);
  const img = ctx2d.getImageData(0, 0, VISION_WIDTH, VISION_HEIGHT);
  // transfer a copy; nothing leaves device
  const buf = img.data.slice().buffer;
  worker.postMessage({ type: "frame", buffer: buf, width: VISION_WIDTH, height: VISION_HEIGHT }, [buf]);
}

export function stopCamera(): void {
  running = false;
  cancelAnimationFrame(raf);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video?.pause();
  video = null;
  worker?.terminate();
  worker = null;
  ctx2d = null;
  canvas = null;
  const s = useStore.getState();
  s.setSense("camera", false);
  s.setVision({ motionCentroid: { x: 0, y: 0 }, meanLuminance: 0.5, motion: 0, hasMotion: false });
  s.setMotion(0);
}

export function isCameraActive(): boolean {
  return running;
}
