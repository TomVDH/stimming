---
# stimming-raux
title: 'Putty: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:putty
created_at: 2026-12-01T17:37:41Z
updated_at: 2026-12-14T20:07:12Z
parent: stimming-3s8z
---


Port the Putty inline module to strict TypeScript without changing behaviour.

- [x] Move the module to src/main.ts and load dist/main.js
- [x] Add the toy tsconfig and fix strict errors with types only
- [x] Run npm run build, then npm run check
- [x] Update the toy doc and ports.md
- [ ] Frame check in the in-app pane

Verification:
- All 202 initial strict errors are resolved without `any` or suppression comments.
- `npm run build` passes and writes `putty/dist/main.js` (23.4 KB).
- `npm run check` reports `ok putty/tsconfig.json`. The root project has only the known unrelated `shared/wayback.js:40` error.
- Three DOM non-null assertions cover the stage, canvas and failure line from `index.html`. No `as` assertions were added.

## Summary of Changes

Closed in the 2026-12-05 bean audit: putty/src is on main. The frame check moved to stimming-wvhi.
