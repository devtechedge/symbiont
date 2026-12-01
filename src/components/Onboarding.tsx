import { useState } from "react";
import { useStore } from "../store";
import { audio } from "../audio/engine";

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const name = useStore((s) => s.genome.name);
  const setName = useStore((s) => s.setName);
  const setOnboardingDone = useStore((s) => s.setOnboardingDone);

  const steps = [
    {
      title: "You are meeting a living thing.",
      body: "SYMBIONT is a bioluminescent deep-sea organism that breathes, sees, hears, and feels. It runs entirely on your device.",
    },
    {
      title: "Name it.",
      body: "Give your organism a name. It remembers you across visits.",
    },
    {
      title: "Optional senses.",
      body: "Camera, microphone, and tilt are optional. Permissions are asked plainly. No frame, sample, or event ever leaves your device.",
    },
    {
      title: "Make it yours.",
      body: "Tune glow, bloom, tentacles, breath, current, plankton. Share a genome URL. Mute anytime. Press d for a dev overlay.",
    },
  ];

  function arm(): void {
    void audio.arm().then(() => useStore.getState().setAudioArmed(true));
  }

  function finish(): void {
    setOnboardingDone(true);
    arm();
    audio.chime("delighted");
  }

  const s = steps[step]!;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-scrim p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Welcome">
      <div className="rise-in w-full max-w-md rounded-2xl border border-violet-dim/50 bg-abyss-2 p-6 shadow-2xl">
        <div className="mb-1 text-[11px] uppercase tracking-wider text-cyan">Step {step + 1} of {steps.length}</div>
        <h2 className="mb-2 text-xl font-semibold text-warm">{s.title}</h2>
        <p className="mb-4 text-sm leading-relaxed text-cool">{s.body}</p>

        {step === 1 && (
          <input
            type="text"
            value={name}
            maxLength={32}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nautiloid"
            aria-label="Name your organism"
            className="mb-4 w-full rounded-md border border-violet-dim/50 bg-abyss-1 px-3 py-2 text-sm text-warm outline-none focus-visible:border-cyan"
            onFocus={arm}
          />
        )}

        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={finish} className="text-xs text-cool-dim underline-offset-2 hover:text-warm">
            Skip
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button type="button" onClick={() => setStep((x) => x - 1)} className="rounded-md border border-violet-dim/50 px-3 py-1.5 text-sm text-warm">
                Back
              </button>
            )}
            {step < steps.length - 1 ? (
              <button type="button" onClick={() => { arm(); setStep((x) => x + 1); }} className="rounded-md border border-cyan-dim bg-cyan/10 px-3 py-1.5 text-sm font-medium text-cyan-bright">
                Next
              </button>
            ) : (
              <button type="button" onClick={finish} className="rounded-md border border-cyan-dim bg-cyan/10 px-3 py-1.5 text-sm font-medium text-cyan-bright">
                Meet {name || "it"}
              </button>
            )}
          </div>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-cool-dim">
          100% client-side. No frame, sample, or event ever leaves your device.
        </p>
      </div>
    </div>
  );
}
