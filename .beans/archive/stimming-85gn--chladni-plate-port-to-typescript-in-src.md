---
# stimming-85gn
title: 'Chladni plate: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:chladni
created_at: 2026-12-07T20:42:36Z
updated_at: 2026-12-14T20:07:54Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Main inline module in chladni/index.html to chladni/src/main.ts; short intro script stays inline; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in chladni
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp`: `SAME 1279 lines`.
- `tsc`: `npx tsc -p chladni/tsconfig.json --noEmit` exits 0 with 0 errors.
- Casts: line 183, `KeyboardEvent` for key access at a DOM event boundary.
- Casts: line 185, `PointerEvent` for pointer type access at a DOM event boundary.
- Casts: line 274, `PanNode` for the optional stereo panner audio boundary.
- Casts: line 896, blur pass tuples for typed WebGL target and direction access.
- Casts: lines 1142 and 1147, `Element` for keyboard event target access at DOM boundaries.
- Non-null assertions: line 15, stage, canvas and rail lookups guaranteed by the page HTML.
- Non-null assertions: line 663, shader creation required by the existing compile path.
- Non-null assertions: line 668, program creation required by the existing link path.
- Non-null assertions: line 677, active uniform metadata for an index returned by WebGL.
- Non-null assertions: line 703, WebGL context creation followed by the existing unavailable context guard.
- Non-null assertions: lines 882 and 898, framebuffers assigned during `initGL` before rendering.
- Non-null assertions: line 1086, rail cap and readout lookups guaranteed by the page HTML.
- Non-null assertions: line 1168, failure message lookup guaranteed by the page HTML.
- Setup values using `null!`: line 108, lamp bases assigned by `placeLamps` before rendering.
- Setup values using `null!`: line 139, audio context, output, noise and sand assigned by `audio` before use.
- Setup values using `null!`: lines 659 and 660, WebGL context, programs, vertex array and targets assigned by `initGL` before rendering.
- Setup values using `null!`: line 822, view matrices assigned by `camera` before use.
- `let x!: T`: none.
- Guards added: none. Existing guards remain unchanged.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
