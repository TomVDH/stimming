---
# stimming-ceug
title: 'Glowing tide: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:tide
created_at: 2026-12-08T02:22:12Z
updated_at: 2026-12-14T20:10:17Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] tide/*.js moved to tide/src/*.ts; tide/index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in tide
- [x] Frame check in the in-app pane (2026-12-09: stale modulepreload links removed, clean console, canvas renders)

## Report

- `node tools/portcmp.mjs tide`: `4 of 4 files the same`, `clean`.
- `npx tsc -p tide/tsconfig.json --noEmit`: exit 0, 0 errors.
- `tide/src/main.ts:13`: `as HTMLElement` for the stage lookup guaranteed by `tide/index.html`.
- `tide/src/main.ts:14`: `as HTMLElement` for the failure element guaranteed by `tide/index.html`.
- `tide/src/main.ts:148`: `scene!` because setup succeeds before the frame loop starts.
- `tide/src/main.ts:223`: `as PointerEvent` at the DOM event boundary for pointer id access.
- `tide/src/main.ts:268`: `scene!` because setup succeeds before prewarm runs.
- `tide/src/main.ts:287`: `gl!` because setup succeeds before the first frame finishes.
- `tide/src/scene.ts:333`: `createVertexArray()!` at the WebGL boundary for the required fullscreen VAO.
- `tide/src/scene.ts:335`: `stirA: Target = null!` for a target initialized by resize before drawing.
- `tide/src/scene.ts:335`: `stirB: Target = null!` for a target initialized by resize before drawing.
- `tide/src/scene.ts:335`: `refl: Target = null!` for a target initialized by resize before drawing.
- `tide/src/scene.ts:335`: `hdr: Target = null!` for a target initialized by resize before drawing.
- `tide/src/sound.ts:22`: `kit.out!` because a live audio kit has created its output gain.
- `tide/src/sound.ts:29`: `kit.noise!` because callers guard the noise buffer before creating a loop.
- `tide/src/waves.ts:31`: `as Camera` for the setup object whose methods are assigned immediately below.
- `let x!: T`: none.
- Added guards: none.

DONE stimming-ceug

## QA sweep 2026-12-09

The in-app pane load is not clean: stale `<link rel="modulepreload">` entries still point at removed JS files (tide/waves.js, scene.js, sound.js). `dist/main.js` loads, but the 404s fail the clean-console gate. Remove the stale preload links, then re-run the frame check.

## Summary of Changes

Closed after the preload cleanup: removed the stale modulepreload links to deleted JS files, re-ran the in-app pane frame check, clean console and rendered canvas.
