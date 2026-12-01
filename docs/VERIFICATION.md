# Verification

## Local (this session)
- `npm run lint`: clean.
- `npm test`: 68+ unit tests passed.
- `npm run build`: TypeScript strict + Vite production green. Initial JS <=300KB gz; postprocessing + vision worker lazy.
- `npm run verify`: green.

## E2E
Playwright Chromium 1440x900 + 390x844. Real screenshots captured to docs/screenshots. (`npm run test:e2e`.)

## Production
- Public repo: https://github.com/devtechedge/symbiont
- Live HTTPS: https://symbiont-adm4ups4c-devtechedge1.vercel.app
- `curl` HTTPS -> 200.
- `node scripts/verify-production.mjs <url>` -> http200 + https + sceneRenders + dockMutates + snapshotExports + mobileClean + noConsoleErrors.
- Production screenshot: docs/screenshots/production.png.

## Photosensitivity + motion
No flash above 3Hz. prefers-reduced-motion calm. Static grain.

## Git
Conventional commits. `git rev-list --count HEAD` >=65. Phase order. No empty/fabricated commits. docs/JOURNEY.md maps phases to ranges.
