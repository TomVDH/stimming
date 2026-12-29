---
# stimming-c1cf
title: 'Rain: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:rain
created_at: 2026-12-01T05:17:43Z
updated_at: 2026-12-14T20:12:54Z
parent: stimming-3s8z
---


Port rain/main.js and its inline intro module to strict TypeScript without changing behaviour.

- [x] Move the toy and inline intro to src/main.ts and load dist/main.js
- [x] Add the toy tsconfig and fix strict errors with types only
- [x] Run npm run build, then npm run check
- [x] Delete main.js and remove rain from the root include
- [x] Update the toy doc and ports.md
- [ ] Frame check in the in-app pane

## Verification

`npm run build` passes. `rain/tsconfig.json` reports ok. The root project fails only on the known `shared/wayback.js:40` diagnostic, with no Rain error.

Resolved 467 strict diagnostics. `src/` holds only `main.ts`, including the former inline intro. Nine type assertions cover the prefixed audio constructor, keyboard and pointer event boundaries, two WebGL resource creations, the WebGL context, two keyboard event targets, and the guaranteed fail element. Two non-null assertions cover the guaranteed pane and canvas elements.

## Summary of Changes

Closed in the 2026-12-05 bean audit: rain/src is on main. The frame check moved to stimming-wvhi.
