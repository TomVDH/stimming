---
# stimming-xcr9
title: 'Opal turn: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:opal
created_at: 2026-12-07T22:09:24Z
updated_at: 2026-12-14T20:08:31Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] opal/*.js moved to opal/src/*.ts; opal/index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in opal
- [x] Frame check in the in-app pane (2026-12-09: stale modulepreload links removed, clean console, canvas renders)

## Report

- `node tools/portcmp.mjs opal`: `5 of 5 files the same`, `clean`.
- `npx tsc -p opal/tsconfig.json --noEmit`: exit 0, 0 errors.
- `opal/src/main.ts:13`: `as HTMLElement` for the stage element guaranteed by `opal/index.html`.
- `opal/src/main.ts:14`: `as HTMLElement` for the failure element guaranteed by `opal/index.html`.
- `opal/src/main.ts:275`: `as PointerEvent` at the DOM event boundary for pointer id access.
- `opal/src/main.ts:281`: two `as PointerEvent` casts at the DOM event boundary for pointer coordinates.
- `opal/src/main.ts:349`: `gl!` because successful `setup()` establishes the context before the first frame.
- `opal/src/render.ts:33`: `as WebGLTexture` at the WebGL texture creation boundary.
- `opal/src/sound.ts:34`: `kit.out!` because the live audio context establishes the kit output.
- `opal/src/sound.ts:55`: `kit.out!` because the live audio context establishes the kit output.
- `opal/src/sound.ts:92`: `kit.out!` because the live audio context and noise establish the kit output.
- `let x!: T` declarations: none.
- Guards added: none.
- Frame check in the in-app pane remains open.

## QA sweep 2026-12-09

The in-app pane load is not clean: stale `<link rel="modulepreload">` entries still point at removed JS files (opal/domains.js, render.js, shaders.js, sound.js). `dist/main.js` loads, but the 404s fail the clean-console gate. Remove the stale preload links, then re-run the frame check.

## Summary of Changes

Closed after the preload cleanup: removed the stale modulepreload links to deleted JS files, re-ran the in-app pane frame check, clean console and rendered canvas.
