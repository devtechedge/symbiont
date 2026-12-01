# Contributing

SYMBIONT is MIT. 100% client-side; keep it that way. No network, no backend, no ML, no asset files, no default grays, no em dashes in public text.

## Workflow
1. `npm install`
2. `npm run verify` (lint + test + build) green before committing.
3. Conventional commits (feat/fix/perf/test/docs/refactor/chore). No empty commits. No dump commits. Each commit leaves `npm run build` green.
4. Keep `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/JOURNEY.md`, README current.
5. Playwright e2e for user-visible changes.

## Style
TypeScript strict. ESLint + Prettier. `format`. No placeholders, no TODOs, no stubs.
