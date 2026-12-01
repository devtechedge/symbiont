import { useEffect } from "react";
import CreatureCanvas from "./components/CreatureCanvas";
import TopBar from "./components/TopBar";
import HUD from "./components/HUD";
import Dock from "./components/Dock";
import Onboarding from "./components/Onboarding";
import DevOverlay from "./components/DevOverlay";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { useStore } from "./store";
import { audio } from "./audio/engine";
import { loadPersisted, savePersisted } from "./persistence/storage";

export default function App() {
  const onboardingDone = useStore((s) => s.onboardingDone);
  const devOverlay = useStore((s) => s.devOverlay);
  const welcomeBack = useStore((s) => s.welcomeBack);
  const theme = useStore((s) => s.theme);
  const name = useStore((s) => s.genome.name);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    // persistence + visit tracking
    const p = loadPersisted();
    savePersisted({ visits: (p.visits ?? 0) + 1, lastSeen: Date.now() });

    // reduced motion live
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMq = () => useStore.getState().setReducedMotion(mq.matches);
    mq.addEventListener?.("change", onMq);

    // arm audio on first gesture
    const arm = () => void audio.arm().then(() => useStore.getState().setAudioArmed(true));
    window.addEventListener("pointerdown", arm, { once: true });
    window.addEventListener("keydown", arm, { once: true });

    // 'd' dev overlay
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "d" && !isTypingTarget(ev.target)) useStore.getState().toggleDevOverlay();
    };
    window.addEventListener("keydown", onKey);

    // sync muted
    audio.setMuted(useStore.getState().muted);

    return () => {
      mq.removeEventListener?.("change", onMq);
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <main className="grain relative h-full w-full overflow-hidden">
      {/* staged entrance backdrop */}
      <div className="pointer-events-none absolute inset-0 rise-in" style={{ background: "radial-gradient(120% 90% at 50% 8%, rgba(20,32,74,0.5), transparent 60%)" }} aria-hidden />

      <ErrorBoundary label="Renderer">
        <CreatureCanvas />
      </ErrorBoundary>

      <TopBar />
      <HUD />
      {devOverlay && <DevOverlay />}

      {welcomeBack && onboardingDone && (
        <p className="absolute left-1/2 top-14 z-20 -translate-x-1/2 rounded-full border border-cyan-dim/50 bg-abyss-1/80 px-3 py-1 text-xs text-cyan-bright backdrop-blur" role="status">
          Welcome back, {name}. Your organism remembers you.
        </p>
      )}

      <ErrorBoundary label="Controls">
        <Dock />
      </ErrorBoundary>

      {!onboardingDone && <Onboarding />}

      {/* throttled aria-live mood announcements */}
      <MoodAnnouncer />
    </main>
  );
}

function MoodAnnouncer() {
  // mood is announced via HUD; keep a separate polite live region for screen readers
  const mood = useStore((s) => s.mood);
  return (
    <div className="sr-only" aria-live="polite" aria-atomic="true">
      Organism mood: {mood}
    </div>
  );
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!target) return false;
  const el = target as HTMLElement;
  const tag = el.tagName?.toLowerCase();
  return tag === "input" || tag === "textarea" || tag === "select" || el.isContentEditable;
}
