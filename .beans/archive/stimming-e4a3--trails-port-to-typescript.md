---
# stimming-e4a3
title: 'Trails: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:trails
created_at: 2026-12-01T17:47:23Z
updated_at: 2026-12-14T20:08:37Z
parent: stimming-3s8z
---


Port the Trails inline module to strict TypeScript without changing behaviour.

- [x] Move the module to src/main.ts and load dist/main.js
- [x] Add the toy tsconfig and fix strict errors with types only
- [x] Run npm run build, then npm run check
- [x] Update the toy doc and ports.md
- [ ] Frame check in the in-app pane

Verification:
- All 334 initial strict errors are resolved without `any` or suppression comments.
- `npm run build` passes and writes `trails/dist/main.js` (30.3 KB).
- `npm run check` reports `ok trails/tsconfig.json`. The root project has only the known unrelated `shared/wayback.js:40` error.
- Two DOM non-null assertions cover the stage and failure line from `index.html`. No `as` assertions were added.

## Summary of Changes

Closed in the 2026-12-05 bean audit: trails/src is on main. The frame check moved to stimming-wvhi.
