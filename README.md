# SYMBIONT

[![CI](https://github.com/devtechedge/symbiont/actions/workflows/ci.yml/badge.svg)](https://github.com/devtechedge/symbiont/actions/workflows/ci.yml)

A browser-native living bioluminescent deep-sea organism. It breathes, sees, hears, and feels. 100% client-side. Privacy-absolute. No frame, sample, or event ever leaves your device. No backend. No ML. No assets.

Live demo: https://symbiont-adm4ups4c-devtechedge1.vercel.app

## What it is

SYMBIONT is a single living creature rendered with WebGL2 + Three.js + custom GLSL. One `requestAnimationFrame` loop drives procedural respiration, verlet tentacles, a mood finite-state machine with hysteresis, autonomous metabolism, instanced plankton, marine snow, volumetric god-rays, abyssal fog, and selective bloom. Sound is fully synthesized Web Audio. Optional camera, microphone, and tilt senses run locally. Nothing is recorded. Nothing is sent.

## Behaviors

- LIVE: autonomous energy, curiosity, bond; mood FSM (drifting, curious, delighted, startled, resting) with hysteresis; circadian tint from your local clock; remembers name and bond across visits; welcome back.
- BREATHE: procedural respiration via GLSL vertex displacement; verlet tentacles with buoyancy, drag, current; layered simplex noise; idle never loops exactly.
- SEE: optional webcam; 64x48 local frame-diff in a Web Worker; motion centroid; room-light adaptation; no ML; no recording; visible indicator.
- HEAR: optional microphone; AnalyserNode FFT bass/mid/treble + onset; clap startle; sustained hum soothe; synthesized pentatonic call.
- FEEL: pointer and touch proximity; tentacles reach; fast-strike recoil; gentle stroking raises bond; DeviceOrientation tilt (iOS permission); navigator.vibrate haptics.

## Control dock

Permanently visible. Live controls: glow, bloom, tentacle count, breath rate, current strength, plankton density, mic sensitivity, camera sensitivity, biome (Abyss / Vent / Glacier), quality (cinematic / balanced / battery). Plus Reset, Randomize, Share genome (URL seed reproduces the exact creature), PNG snapshot. Naming. Sense toggles with plain-language privacy and graceful denied states. Skippable remembered onboarding. Always-visible mute. Press `d` for a dev overlay (fps, draw calls, band energies, FSM). Keyboard operable. `prefers-reduced-motion` calm mode. No flash above 3Hz. AA contrast. In-palette scrollbars. No default grays.

## Architecture

```mermaid
flowchart TD
  senses[Senses] --> fsm[Mood FSM hysteresis]
  mic[Mic FFT] --> fsm
  cam[Webcam 64x48 worker] --> fsm
  meta[Metabolism] --> fsm
  fsm --> render[WebGL2 renderer + synth audio]
  genome[Seeded genome] --> render
  render --> out[Bell + tentacles + plankton + snow + godrays + bloom]
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DECISIONS.md](docs/DECISIONS.md), [docs/JOURNEY.md](docs/JOURNEY.md), [docs/UNIQUENESS.md](docs/UNIQUENESS.md).

## Screenshots

![Desktop](docs/screenshots/desktop-1440x900.png)

![Mobile](docs/screenshots/mobile-390x844.png)

## Privacy

100% client-side. No frame, sample, or event ever leaves your device. Camera and microphone are optional, processed locally, never recorded. No network API. No analytics. No ML.

## Run

```bash
npm install
npm run dev
```

## Verify

```bash
npm run lint
npm test
npm run build
npm run test:e2e
```

ESLint + Prettier clean. Vitest >=25 unit tests. Playwright e2e. TypeScript strict.

## Stack

Vite 6 + React 19 + TypeScript strict + Three.js r170 WebGL2 + Tailwind v4 + Zustand + Web Audio + Web Worker + Fontsource. MIT.
