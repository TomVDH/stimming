---
# stimming-nrlz
title: 'Eyes: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:eyes
created_at: 2026-12-01T05:04:36Z
updated_at: 2026-12-14T20:06:34Z
parent: stimming-3s8z
---


Port eyes/main.js to strict TypeScript without changing behaviour.

- [x] Move the toy module to src/main.ts and load dist/main.js
- [x] Add the toy tsconfig and fix strict errors with types only
- [x] Run npm run build, then npm run check
- [x] Delete main.js and remove eyes from the root include
- [x] Update the toy doc and ports.md
- [ ] Frame check in the in-app pane

## Verification

`npm run build` passes. `eyes/tsconfig.json` reports ok. The root project fails only on the known `shared/wayback.js:40` diagnostic, with no Eyes error.

Resolved 291 strict diagnostics. `src/` holds only `main.ts`. Six type assertions cover the live-audio output, two WebGL resource creations, the WebGL context, the keyboard event target, and the guaranteed fail element. Two non-null assertions cover the guaranteed stage and canvas elements.

## Summary of Changes

Closed in the 2026-12-05 bean audit: eyes/src is on main. The frame check moved to stimming-wvhi.
