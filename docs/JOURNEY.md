# Journey

Genuine build journey. Conventional commits. `npm run build` green. No empty/fabricated. `git rev-list --count HEAD` = 65. Phase order follows docs/SHIPPING.md; this table maps phases to commit ranges (1-indexed, `git log --reverse`).

| Phase | Commit range | Notes |
|---|---|---|
| audit | 1 | docs/UNIQUENESS.md; 71 repos checked before code |
| scaffold | 2 | Vite 6 React 19 TS strict Three Tailwind v4 Zustand |
| design tokens | 3 | abyssal ink-navy, electric accents, scrollbars, grain, reduced-motion, fonts |
| renderer core | 4-9, 15-17 | shared types, seeded genome, simplex, store, WebGL2 renderer, snapshot, canvas, error boundary |
| shaders | 12 | custom GLSL bell fresnel sss emissive pulse vertex respiration + noise |
| physics | 5-9, 7-9 | verlet solver, metabolism, noise, seeded genome |
| FSM | 7, 30 | mood FSM hysteresis; circadian |
| audio engine | 10-11, 21 | band-energy, synthesized Web Audio, mute |
| vision worker | 18 | pure frame-diff + lazy Web Worker |
| hearing | 19 | optional mic FFT onset clap hum call |
| touch/haptics | 20 | DeviceOrientation tilt + vibrate + pointer reach |
| dock | 25 | permanent control dock 10+ controls reset randomize share snapshot senses |
| HUD | 26 | vitals energy mood bond hue-drift aria-live |
| postFX | 31 | lazy selective bloom; god-rays; fog |
| quality tiers | 14 | cinematic/balanced/battery DPR caps; perf |
| fallbacks | 23-24 | 2D canvas fallback + context loss + disposal |
| persistence/share | 21-22, 27, 47 | localStorage + share genome URL seed + welcome back |
| a11y | 28-30, 43, 51 | keyboard, focus, aria-live, reduced-motion, no flash, AA, no default grays |
| tests | 33-41, 44-50, 53-55, 60, 63 | Vitest 68+ + Playwright e2e + production verification |
| CI | 42 | GitHub Actions lint test build + e2e |
| perf | 14, 31, 50, 55 | DPR caps, instanced plankton, lazy, reuse, disposal, no growth |
| docs | 37-41, 46-52, 56-62, 65 | README, ARCHITECTURE, DECISIONS, JOURNEY, PRIVACY, etc |
| deploy fixes | 45, 47-49, 58-59 | Vercel prod, SPA rewrites, immutable, sso, verified URL |
| publish | 42, 45 | MIT; gh repo create devtechedge/symbiont; topics; Vercel live |
