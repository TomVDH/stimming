---
# stimming-rrei
title: 'Pendulum wave: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:pendulum
created_at: 2026-12-07T20:42:36Z
updated_at: 2026-12-14T20:10:09Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Main inline module in pendulum/index.html to pendulum/src/main.ts; short intro script stays inline; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in pendulum
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp.mjs pendulum`: `SAME 1207 lines`, 0 diffs.
- `npx tsc -p pendulum/tsconfig.json --noEmit`: exit 0, 0 errors.
- Casts at `pendulum/src/main.ts:29` and `pendulum/src/main.ts:32`: `as KeyEntry[]` types the two bar settings boundaries.
- Cast at `pendulum/src/main.ts:869`: `as Text` types the warp readout's existing text node.
- Cast at `pendulum/src/main.ts:944`: `as Three.PerspectiveCamera` selects the perspective branch after the isometric early return.
- Cast at `pendulum/src/main.ts:1050`: `as Element` types the keyboard event target for `closest`.
- Non-null assertions at `pendulum/src/main.ts:18`: the first storage value is narrowed by the `includes` condition; the second is known non-null inside its true branch.
- Non-null assertions at `pendulum/src/main.ts:36`, `pendulum/src/main.ts:853`, and `pendulum/src/main.ts:1078`: the page's own HTML guarantees `#stage`, `#warp`, and `.fail`.
- Non-null assertions at `pendulum/src/main.ts:210`, `pendulum/src/main.ts:212`, and `pendulum/src/main.ts:215`: `bus()` runs only after `kit.live()` creates the audio context and output.
- Definite setup value at `pendulum/src/main.ts:320`: the partials loop assigns `first` before `track` reads it.
- Definite setup values at `pendulum/src/main.ts:451`: `THREE`, `renderer`, `scene`, `camera`, `persp`, `iso`, `balls`, `strings`, `bar`, `M`, `SP`, and `SO` are assigned during startup or mesh construction before rendering.
- Definite setup values at `pendulum/src/main.ts:452`: `trails`, `TP`, `BT`, and `bandTex` are assigned during trail construction before rendering.
- Definite setup values at `pendulum/src/main.ts:453`: `ray`, `ndc`, `tmp`, and `look` are assigned during startup before use.
- Non-null assertion at `pendulum/src/main.ts:623`: `setColorAt` allocates `instanceColor` during startup before `paint` runs.
- `let x!: T` declarations: none.
- Added runtime guards: none.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
