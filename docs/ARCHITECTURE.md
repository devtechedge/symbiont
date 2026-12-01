# Architecture

SYMBIONT is a 100% client-side, browser-native living bioluminescent deep-sea organism. Nothing leaves the device: no frame, sample, or event is transmitted. There is no backend, no network API, no ML model, no analytics.

## Stack

- Vite 6 + React 19 + TypeScript strict
- Three.js r170 WebGL2 with custom GLSL
- Tailwind v4 design tokens (abyssal ink-navy, electric cyan, violet, hot magenta, amber, coral, warm/cool neutrals; no default grays; custom in-palette scrollbars)
- Zustand store
- Web Audio synthesis (zero asset files)
- Web Worker for vision frame-diff
- Fontsource self-hosted Space Grotesk + IBM Plex Mono
- Vitest unit tests; Playwright e2e; ESLint + Prettier

## One rAF loop

A single `requestAnimationFrame` loop in `src/render/renderer.ts` drives everything per frame: damped orbit, procedural respiration, verlet physics, plankton, marine snow, god-rays, mood FSM step, metabolism step, audio reactivity, mic analyser read, render. Photosensitivity guard caps flash under 3Hz; `prefers-reduced-motion` engages calm mode.

## Creature

```mermaid
flowchart TD
  senses[Senses] -->|motion luminance onset stroke proximity tilt| inputs[MoodInput]
  mic[Microphone FFT] --> inputs
  cam[Webcam 64x48 worker] --> inputs
  inputs --> fsm[Mood FSM hysteresis]
  fsm --> mood[Mood]
  meta[Metabolism] --> vitals[energy curiosity bond]
  vitals --> fsm
  mood --> render[Renderer + Audio]
  vitals --> render
  genome[Genome seeded] --> render
```

### LIVE
`src/creature/metabolism.ts` autonomous energy/curiosity/bond. `src/creature/moodFsm.ts` hysteresis FSM (drifting, curious, delighted, startled, resting). Circadian tint follows local clock. `src/persistence/storage.ts` localStorage name + bond + visits + welcome-back.

### BREATHE
`src/render/shaders/bell.vert.glsl` GLSL vertex displacement respiration + layered simplex noise. `src/creature/verlet.ts` verlet tentacle chains with buoyancy, drag, current. `src/creature/noise.ts` seeded simplex + fbm; idle never loops exactly.

### SEE
`src/senses/camera.ts` optional webcam; downscale 64x48; `src/workers/vision.worker.ts` frame-diff in a Web Worker; `src/vision/frameDiff.ts` pure motion centroid + mean luminance. Turns toward movement; glow adapts to room light. No ML; no recording; visible indicator.

### HEAR
`src/senses/mic.ts` AnalyserNode FFT; `src/audio/bandEnergy.ts` bass/mid/treble + onset; clap startle; sustained hum soothe; `src/audio/engine.ts` synthesized pentatonic call.

### FEEL
Pointer/touch proximity; tentacles reach; fast strike recoil; gentle stroking raises bond; `src/senses/tilt.ts` DeviceOrientation tilt current (iOS permission); `navigator.vibrate` haptics.

## Rendering

Custom GLSL: fresnel rim, faked subsurface scattering, emissive pulse map. Lazy `src/render/postfx.ts` selective bloom. Volumetric god-ray shafts. Abyssal `FogExp2`. Thousands of instanced plankton (`InstancedMesh`). Drifting marine snow. `src/render/biome.ts` Abyss/Vent/Glacier. `src/render/quality.ts` adaptive tiers; DPR cap 2 desktop / 1.5 mobile; reuse geometry/material; bake environment once; never rebuild pipelines per frame. `webglcontextlost/restored`; `visibilitychange` pause; `ResizeObserver`; full disposal on unmount. `src/render/fallback2d.ts` genuine animated 2D fallback.

## Audio

Fully synthesized Web Audio; filtered-noise water ambience; breath swells; event chimes 1:1; pentatonic calls. Arm on first gesture; default ON after; always-visible mute kills all sound.

## Layout

- `src/render/` renderer, shaders, postFX, quality, biome, fallback, snapshot
- `src/creature/` genome, FSM, metabolism, verlet, noise, rng
- `src/audio/` engine, bandEnergy
- `src/senses/` camera, mic, tilt
- `src/vision/` frameDiff; `src/workers/` vision worker
- `src/persistence/` localStorage + share URL
- `src/components/` UI; `src/store.ts`; `src/App.tsx`

See `docs/DECISIONS.md` and `docs/JOURNEY.md`.
