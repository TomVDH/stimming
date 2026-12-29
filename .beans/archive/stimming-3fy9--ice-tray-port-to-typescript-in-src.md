---
# stimming-3fy9
title: 'Ice tray: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:ice
created_at: 2026-12-07T20:42:36Z
updated_at: 2026-12-14T20:10:44Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Inline module in ice/index.html to ice/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in ice
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp.mjs ice`: `SAME 1175 lines`.
- `npx tsc -p ice/tsconfig.json --noEmit`: exit 0, 0 errors.
- `as` line 16: `linFit` returns a three-number RGB tuple for `Color.setRGB`.
- `as` line 255: persisted ice choice indexes the `ICE` settings table.
- `as` lines 791 and 792: the scene fog is the `THREE.Fog` created on line 79.
- `as` line 988: the Three renderer supports `transmissionResolutionScale`, but its installed type declaration omits it.
- `as` line 1011: `sfx` guards `kit.noise` before `burst` assigns the audio buffer.
- `as` lines 1022, 1033, 1074, and 1080: live audio creates `kit.out` before these connections can run.
- `as` line 1023: `sfx` guards `kit.noise` before `burst` reads its duration.
- `as` line 1067: `audioStep` guards `kit.noise` before `bedChain` closes over it.
- `!` line 14: the page HTML guarantees the `stage` element.
- `!` line 64: the stage HTML guarantees the `.fail` element.
- `null!` line 276: `buildCubes` creates `cubes` during setup before first use.
- `null!` line 287: `buildTray` creates `trayMesh`, `trayGhost`, `basePos`, and `baseNrm` during setup before first use.
- `null!` line 421: `buildCubes` creates `cubeGhost` during setup before first use.
- `let x!: T`: none.
- Guards added: none.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
