---
# stimming-6r9n
title: 'Foghorn: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:foghorn
created_at: 2026-12-01T04:49:26Z
updated_at: 2026-12-14T20:10:46Z
parent: stimming-3s8z
---


Port foghorn/main.js to strict TypeScript without changing behaviour.

- [x] Move the toy module to src/main.ts and load dist/main.js
- [x] Add the toy tsconfig and fix strict errors with types only
- [x] Run npm run build, then npm run check
- [x] Delete main.js and remove foghorn from the root include
- [x] Update the toy doc and ports.md
- [ ] Frame check in the in-app pane

## Resolved blocker

`npm run build` passed. Foghorn source had zero strict diagnostics. `npm run check` initially failed the Foghorn project on `shared/glsl-prune.js:20`: parameter `end` implicitly had `any`. The root project also has the known unrelated `shared/wayback.js:40` error. The port initially left shared untouched. PR #114 added the shared JSDoc type. The Foghorn project now passes strict checking.

## Verification

`npm run build` passes. `foghorn/tsconfig.json` reports ok. The root project fails only on the known `shared/wayback.js:40` diagnostic, with no Foghorn error.

Resolved 60 toy-side strict diagnostics. `src/` holds only `main.ts`. Six type assertions cover the shared environment boundary, one guaranteed fail element, two live-audio outputs, the time choice, and the present ship query value. One non-null assertion covers the guaranteed stage element.

## Summary of Changes

Closed in the 2026-12-05 bean audit: foghorn/src is on main. The frame check moved to stimming-wvhi.
