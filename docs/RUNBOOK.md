# Runbook

## Local
`npm install`, `npm run dev`, `npm run verify`, `npm run test:e2e`.

## Deploy
`npm run build`. `vercel --prod --yes`. `vercel.json` SPA rewrites + immutable hashed `/assets`. Verify `curl -s -o /dev/null -w "%{http_code}" <url>` = 200. `node scripts/verify-production.mjs <url>`. Commit verified URL in README.

## Senses
Camera + mic require HTTPS + user permission. iOS tilt requires user gesture. Graceful denied. No data leaves device.

## Context loss
`webglcontextlost` pauses; `webglcontextrestored` rebuilds. `visibilitychange` pause. Full disposal on unmount. Without WebGL2, 2D canvas fallback.

## Memory
No server state. Clear localStorage `symbiont.v1` to reset. Share `?seed=`.
