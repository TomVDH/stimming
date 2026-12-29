---
# stimming-196b
title: 'Dichroic glass: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:dichroic
created_at: 2026-12-07T22:18:43Z
updated_at: 2026-12-14T20:12:10Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] dichroic/*.js moved to dichroic/src/*.ts; dichroic/index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in dichroic
- [x] Frame check in the in-app pane (2026-12-09: stale modulepreload links removed, clean console, canvas renders)

## Report

- `node tools/portcmp.mjs dichroic`: 5 of 5 files the same, clean.
- `npx tsc -p dichroic/tsconfig.json --noEmit`: exit 0, 0 errors.
- `dichroic/src/main.ts:15`: `!` on the stage lookup, guaranteed by `dichroic/index.html`.
- `dichroic/src/main.ts:16`: `!` on the fail lookup, guaranteed by `dichroic/index.html`.
- `dichroic/src/main.ts:26`: two `as CoatKey` casts narrow the persisted settings boundary.
- `dichroic/src/main.ts:44`: `as CoatKey` narrows the bar choice settings boundary.
- `dichroic/src/main.ts:186`: `faces!` is non-null inside the existing `if (faces)` callback.
- `dichroic/src/main.ts:241`: `as number | null` preserves the null pointer id while allowing pointer capture ids.
- `dichroic/src/main.ts:276`: `as EventListener` crosses the DOM listener boundary for the shared pointer handler.
- `dichroic/src/main.ts:339`: `gl!` is non-null after the existing awaited setup and guard.
- `dichroic/src/sound.ts:36`: `kit.out!` is the established audio output after hall setup.
- `dichroic/src/sound.ts:49`: `kit.out!` is the established audio output during a strike.
- `dichroic/src/sound.ts:98`: `kit.out!` is the established audio output during hum setup.
- No `let x!: T` declarations added.
- No guards added.

DONE stimming-196b

## QA sweep 2026-12-09

The in-app pane load is not clean: stale `<link rel="modulepreload">` entries still point at removed JS files (dichroic/render.js, shaders.js, glass.js, sound.js). `dist/main.js` loads, but the 404s fail the clean-console gate. Remove the stale preload links, then re-run the frame check.

## Summary of Changes

Closed after the preload cleanup: removed the stale modulepreload links to deleted JS files, re-ran the in-app pane frame check, clean console and rendered canvas.
