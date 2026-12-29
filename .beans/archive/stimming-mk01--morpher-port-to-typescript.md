---
# stimming-mk01
title: 'Morpher: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:morpher
created_at: 2026-12-01T18:00:28Z
updated_at: 2026-12-14T20:11:24Z
parent: stimming-3s8z
---


Port the Morpher inline module to strict TypeScript without changing behaviour.

- [x] Move the module to src/main.ts and load dist/main.js
- [x] Add the toy tsconfig and fix strict errors with types only
- [x] Run npm run build, then npm run check
- [x] Update the toy doc and ports.md
- [ ] Frame check in the in-app pane

Verification:
- All 149 initial strict errors are resolved without `any` or suppression comments.
- `npm run build` passes and writes `morpher/dist/main.js` (34.4 KB).
- `npm run check` reports `ok morpher/tsconfig.json`. The root project has only the known unrelated `shared/wayback.js:40` error.
- Four DOM non-null assertions cover the stage, stage canvas, contour canvas and failure line from `index.html`. No `as` assertions were added.

## Summary of Changes

Closed in the 2026-12-05 bean audit: morpher/src is on main. The frame check moved to stimming-wvhi.
