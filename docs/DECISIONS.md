# Decisions

## WebGL2 + Three.js + custom GLSL
WebGL2 baseline; Three.js r170 for scene graph; custom `ShaderMaterial` for bell. Raw WebGL fallback rejected. Without WebGL2, render a genuine animated 2D canvas creature, never an error screen.

## Single rAF loop
One `requestAnimationFrame` drives physics, FSM, metabolism, audio reactivity, render. Mic analyser read inside loop. No separate render/audio loops.

## No backend, no network
100% client-side; privacy-absolute; no frame/sample/event leaves device. No ML dependencies. Web Worker for frame-diff keeps vision off main thread.

## Synthesized audio
Zero asset files; Web Audio synthesis; arm on first gesture; default ON; master mute.

## Verlet tentacles
Simple distance-constrained verlet chains; buoyancy; drag; current; reach; pinned base. Cheaper and stabler than spring physics; deterministic.

## Mood FSM hysteresis
Minimum dwell + hysteresis band prevents flicker; startled priority; calm mode increases dwell. Pure `stepMood` tested.

## Adaptive quality tiers
cinematic/balanced/battery; DPR cap 2/1.5; counts; bloom toggle; lazy postFX. Never rebuild pipelines per frame.

## Seeded genome
mulberry32; `?seed=` reproduces exact creature; Share Genome. Randomize. Reset.

## localStorage memory
Name, bond, genome, onboarding, muted, reducedMotion, visits. No server. Share via URL.

## Reduced motion + photosensitivity
prefers-reduced-motion calm; no flash >3Hz; static grain.

## Tailwind v4 + Fontsource
Self-hosted Space Grotesk + IBM Plex Mono; tokens; no default grays; custom scrollbars; AA contrast.

## Testing
Vitest units (>=25) for FSM, band-energy, worker frame-diff, verlet, genome, metabolism, noise. Playwright e2e. `tsc -b` strict. ESLint + Prettier.

## Deployment
Vercel CLI `--prod`; `vercel.json` SPA rewrites + immutable hashed assets; verify curl 200 + Playwright production. MIT.
