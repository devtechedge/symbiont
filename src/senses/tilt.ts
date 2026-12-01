import { useStore } from "../store";

// DeviceOrientation tilts the current. Handle iOS permission prompt. Haptics via navigator.vibrate.

let listening = false;

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<"granted" | "denied" | "prompt">;
}

export async function startTilt(): Promise<boolean> {
  if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
    useStore.getState().setSense("tiltDenied", true);
    useStore.getState().setSense("tilt", false);
    return false;
  }
  const DOE = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
  try {
    if (typeof DOE.requestPermission === "function") {
      const perm = await DOE.requestPermission();
      if (perm !== "granted") {
        useStore.getState().setSense("tiltDenied", true);
        useStore.getState().setSense("tilt", false);
        return false;
      }
    }
  } catch {
    useStore.getState().setSense("tiltDenied", true);
    useStore.getState().setSense("tilt", false);
    return false;
  }

  if (!listening) {
    window.addEventListener("deviceorientation", onOrientation);
    listening = true;
  }
  useStore.getState().setSense("tiltDenied", false);
  useStore.getState().setSense("tilt", true);
  return true;
}

function onOrientation(ev: DeviceOrientationEvent): void {
  // gamma left/right, beta front/back; map to -1..1 current
  const gamma = ev.gamma ?? 0; // -90..90
  const beta = ev.beta ?? 0; // -180..180
  const x = clamp(gamma / 45, -1, 1);
  const y = clamp((beta - 90) / 45, -1, 1);
  useStore.getState().setTilt({ x, y });
}

export function stopTilt(): void {
  if (listening) {
    window.removeEventListener("deviceorientation", onOrientation);
    listening = false;
  }
  useStore.getState().setSense("tilt", false);
  useStore.getState().setTilt({ x: 0, y: 0 });
}

export function vibrate(pattern: number | number[] = 12): void {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
