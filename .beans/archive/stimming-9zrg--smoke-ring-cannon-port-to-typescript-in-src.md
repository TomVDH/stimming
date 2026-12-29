---
# stimming-9zrg
title: 'Smoke ring cannon: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:vortex
created_at: 2026-12-07T21:54:43Z
updated_at: 2026-12-14T20:11:39Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] Inline module in vortex/index.html to vortex/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in vortex
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp`: `SAME 1450 lines`, 0 diffs.
- `tsc`: `npx tsc -p vortex/tsconfig.json --noEmit` exits 0 with 0 errors.
- Type assertions at `vortex/src/main.ts:6` and `vortex/src/main.ts:1454`: DOM elements guaranteed by the page.
- Type assertions at `vortex/src/main.ts:37`, `vortex/src/main.ts:46`, `vortex/src/main.ts:48`, and `vortex/src/main.ts:50`: settings callback values constrained by their declared options.
- Type assertions at `vortex/src/main.ts:61` and `vortex/src/main.ts:64`: persisted settings constrained by their declared options.
- Type assertions at `vortex/src/main.ts:80` and `vortex/src/main.ts:187`: factory records receive their remaining fields during firing or ring removal; no runtime initializers added.
- Type assertions at `vortex/src/main.ts:776`, `vortex/src/main.ts:777`, `vortex/src/main.ts:785`, `vortex/src/main.ts:787`, `vortex/src/main.ts:792`, `vortex/src/main.ts:804`, `vortex/src/main.ts:811`, `vortex/src/main.ts:836`, `vortex/src/main.ts:847`, `vortex/src/main.ts:869`, `vortex/src/main.ts:873`, `vortex/src/main.ts:887`, and `vortex/src/main.ts:895`: WebGL creation, query, context, and extension boundaries.
- Type assertion at `vortex/src/main.ts:858`: WebGL texture union supports either a render target or a raw texture.
- Setup values initialized with `null!` at `vortex/src/main.ts:772`: `gl`, `P`, and `vao` are assigned by `initGL` before rendering.
- Setup values initialized with `null!` at `vortex/src/main.ts:773`: `state`, `nodesTex`, `scene`, `atlas`, `atlasB`, `noiseTex`, and `volT` are assigned by initialization or layout before rendering.
- Non-null assertion at `vortex/src/main.ts:1036`: the queue length condition guarantees `shift()` returns an entry.
- Non-null assertions at `vortex/src/main.ts:1360` and `vortex/src/main.ts:1420`: `kit.live()` guarantees the shared audio output exists on these paths.
- Definite assignment declarations using `let x!: T`: none.
- Guards added for TypeScript: none. All existing guards remain unchanged.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
