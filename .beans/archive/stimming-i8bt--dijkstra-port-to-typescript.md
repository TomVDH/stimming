---
# stimming-i8bt
title: 'Dijkstra: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:dijkstra
created_at: 2026-12-01T05:30:48Z
updated_at: 2026-12-14T20:09:48Z
parent: stimming-3s8z
---


Port dijkstra/main.js to strict TypeScript without changing behaviour.

- [x] Move the toy module to src/main.ts and load dist/main.js
- [x] Add the toy tsconfig and fix strict errors with types only
- [x] Run npm run build, then npm run check
- [x] Delete main.js and remove dijkstra from the root include
- [x] Update the toy doc and ports.md
- [ ] Frame check in the in-app pane

## Published snapshot

Commit `27e2723c` published the mid-port snapshot when Tom requested it. It had 348 remaining strict diagnostics and kept the old `main.js`. The completion commit builds on that snapshot without reverting it.

## Verification

`npm run build` passes. `dijkstra/tsconfig.json` reports ok. The root project fails only on the known `shared/wayback.js:40` diagnostic, with no Dijkstra error.

Resolved 555 strict diagnostics across the port. `src/` holds only `main.ts`. Seven type assertions cover the WebGL context, the LUT texture, two JSON responses, two guaranteed fail elements, and the keyboard event target. One non-null assertion covers the guaranteed stage. Two definite-assignment assertions cover web and gl initialization before top-level boot.

Claude smoke-checked the published snapshot on screen with no console errors. Controls and old-frame comparison remain unchecked.

## Summary of Changes

Closed in the 2026-12-05 bean audit: dijkstra/src is on main. The frame check moved to stimming-wvhi.
