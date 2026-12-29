---
# stimming-y07l
title: 'Dandelion: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:dandelion
created_at: 2026-12-07T20:45:52Z
updated_at: 2026-12-14T20:11:32Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Main inline module in dandelion/index.html to dandelion/src/main.ts; short intro script stays inline; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in dandelion
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `npx tsc -p dandelion/tsconfig.json --noEmit`: exit 0, 0 errors.
- `inlinecmp.mjs dandelion`: `SAME 1291 lines`, 0 diffs.
- Kimi (`crew:1.3`) started the port and hit its 5-hour quota with 30 errors left; Antigravity finished the remaining types and verified.
- `as HTMLElement` line 17: DOM `#stage` lookup guaranteed by `dandelion/index.html`.
- `as KeyboardEvent` line 119: key event boundary after `e.type === 'keydown'`.
- `as PointerEvent` lines 121 and 1047: pointer event boundaries.
- `as Three.BufferGeometry as Three.InstancedBufferGeometry` line 960: Three.js `InstancedBufferGeometry.copy` runtime accepts `PlaneGeometry`.
- `as Element` line 1061: keyboard event target boundary for `closest?.(...)`.
- `!` lines 114, 136, 137: `ac!` after the existing `!ac` guard in `rest()` and `audio()` before `breath()`.
- `!` line 362: `slots[i]!` in `detach(i)`, only called when the caller already checked `if (!s) continue`.
- `!` line 1078: `.fail` lookup guaranteed by `dandelion/index.html`.
- `null!` lines 71, 352, 866, 867, 868: setup values for audio buffers/gain, instance buffers, and lazy Three.js objects assigned during setup before use while keeping initial `null`.
- `let x!: T`: none.
- Guards added: none. No `any`, `@ts-ignore`, `@ts-expect-error`, or new `instanceof`.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
