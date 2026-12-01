# Testing

## Unit (Vitest)
`npm test`. Strict TypeScript. Tests cover FSM transitions + hysteresis + dwell + priority; band-energy math bass/mid/treble normalization onset spectral flux clap hum; worker frame-diff 64x48 grayscale motion centroid luminance threshold; verlet solver pinning length buoyancy drag current reach stability; genome seeded determinism ranges; metabolism clamp regen drain stroke strike; simplex noise determinism + layered non-looping; circadian; quality; biome; persistence. 68+ tests.

## E2E (Playwright)
`npm run test:e2e`. Chromium. 1440x900 + 390x844. Onboarding skippable remembered; every dock control mutates scene; mute; PNG snapshot download; naming + persistence across reload; share genome seed URL; granted senses (`--use-fake-device-for-media-stream`) + denied senses (context-level refusal); no overflow; no console errors; `d` dev overlay; keyboard + canvas label. Real screenshots captured to docs/screenshots.

## Lint + types
`npm run lint`. `npx tsc -b`. ESLint + Prettier. `npm run verify` = lint + test + build.

## Production
`node scripts/verify-production.mjs <https-url>`. HTTPS 200 + scene + dock + snapshot + mobile + no console errors. `npm run build` initial JS <=300KB gz.
