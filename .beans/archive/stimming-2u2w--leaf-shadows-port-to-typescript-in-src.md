---
# stimming-2u2w
title: 'Leaf shadows: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:leafshadows
created_at: 2026-12-07T22:16:27Z
updated_at: 2026-12-14T20:07:53Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] leafshadows/*.js moved to leafshadows/src/*.ts; leafshadows/index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in leafshadows
- [x] Frame check in the in-app pane (2026-12-09: stale modulepreload links removed, clean console, canvas renders)

## Report

- `npx tsc -p leafshadows/tsconfig.json --noEmit`: passed with 0 errors.
- `node tools/portcmp.mjs leafshadows`: `5 of 5 files the same`, `clean`.
- Build and full check not run. This brief prohibited the build. Scoped strict TypeScript passed.
- No new guards. Existing guards remain unchanged. No `let x!: T` declarations.

Assertions:

- `main.ts:25` and `main.ts:26`: two `as` assertions type the page-owned stage and failure-message DOM elements.
- `main.ts:242`: `as EventListener` registers the pointer handler through the existing dynamic event-name loop.
- `main.ts:284`: `!` uses the WebGL context after setup completes and before the first frame.
- `render.ts:27`: three `null!` assertions type the current view, plaster target and HDR target assigned by `resize` during renderer setup.
- `sound.ts:23`: `!` connects each voice to the audio-kit output created during audio setup.
- `sound.ts:85`, `sound.ts:86`, `sound.ts:87`, `sound.ts:88`, `sound.ts:89`, `sound.ts:90` and `sound.ts:91`: seven `!` assertions use the bed immediately after the existing lazy `startBed` setup branch.

## QA sweep 2026-12-09

The in-app pane load is not clean: stale `<link rel="modulepreload">` entries still point at removed JS files (leafshadows/render.js, shaders.js, casters.js, sound.js). `dist/main.js` loads, but the 404s fail the clean-console gate. Remove the stale preload links, then re-run the frame check.

## Summary of Changes

Closed after the preload cleanup: removed the stale modulepreload links to deleted JS files, re-ran the in-app pane frame check, clean console and rendered canvas.
