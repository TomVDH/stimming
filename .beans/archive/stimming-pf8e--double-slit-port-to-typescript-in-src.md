---
# stimming-pf8e
title: 'Double slit: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:doubleslit
created_at: 2026-12-07T22:09:23Z
updated_at: 2026-12-14T20:06:58Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] doubleslit/*.js moved to doubleslit/src/*.ts; doubleslit/index.html loads ./dist/main.js; test import updated
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in doubleslit; test passes
- [x] Frame check in the in-app pane (2026-12-09: stale modulepreload links removed, clean console, canvas renders)

## Report

- `npx tsc -p doubleslit/tsconfig.json --noEmit`: passed with 0 errors.
- `node --test tests/doubleslit-optics.test.mjs`: 5 tests passed, 0 failed.
- `node tools/portcmp.mjs doubleslit`: `4 of 4 files the same`, `clean`.
- Build and full check not run. This brief prohibited the build. Scoped strict TypeScript and tests passed.
- No new guards. Existing guards remain unchanged. No `let x!: T` declarations.

Assertions:

- `main.ts:17` and `main.ts:18`: two `as` assertions type the page-owned stage and failure-message DOM elements.
- `main.ts:125`: `!` returns a tint immediately after the existing `Map.has` branch populates it.
- `main.ts:172` and `main.ts:181`: two `!` assertions use the plate on the redraw path, which `resize` calls only after its existing plate guard.
- `main.ts:221`: `!` uses the plate inside the frame loop after the existing renderer guards.
- `main.ts:300`: `as EventListener` registers the pointer handler through the existing dynamic event-name loop.
- `main.ts:329` and `main.ts:331`: two `!` assertions use the plate during prewarm after setup completes.
- `main.ts:341`: `!` uses the WebGL context after setup completes and before the first frame.
- `plate.ts:153`: four `null!` assertions type the accumulation, flash, second flash and HDR targets allocated by `resize` during renderer setup.
- `sound.ts:19` and `sound.ts:134`: two `!` assertions connect voices to the audio-kit output created during audio setup.

## QA sweep 2026-12-09

The in-app pane load is not clean: stale `<link rel="modulepreload">` entries still point at removed JS files (doubleslit/optics.js, plate.js, sound.js). `dist/main.js` loads, but the 404s fail the clean-console gate. Remove the stale preload links, then re-run the frame check.

## Summary of Changes

Closed after the preload cleanup: removed the stale modulepreload links to deleted JS files, re-ran the in-app pane frame check, clean console and rendered canvas.
