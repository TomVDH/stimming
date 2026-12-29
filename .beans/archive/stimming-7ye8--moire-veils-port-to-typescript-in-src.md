---
# stimming-7ye8
title: 'Moire veils: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:moire
created_at: 2026-12-07T22:09:23Z
updated_at: 2026-12-14T20:06:15Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] moire/*.js moved to moire/src/*.ts; moire/index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in moire
- [x] Frame check in the in-app pane (2026-12-09: stale modulepreload links removed, clean console, canvas renders)

## Report

- `npx tsc -p moire/tsconfig.json --noEmit`: 0 errors.
- `node tools/portcmp.mjs moire`: `2 of 2 files the same`, `clean`. Build not run by instruction.
- No `any`, suppression comments, type assertions, new guards, new `instanceof`, or kind filters.
- No `let x!: T` declarations.
- No assertions in `moire/src/veil.ts`.
- Settings `!`: `moire/src/main.ts:24`, two assertions. The cloth whitelist and fallback guarantee a string setting.
- DOM `!`: `moire/src/main.ts:78` stage; line 82 WebGL context; line 88 failure element. The page and existing failure path guarantee these values.
- Controls `!`: `moire/src/main.ts:89` choice and slider; line 289 slider. The bar specification creates these controls.
- WebGL `!`: `moire/src/main.ts:100` vertex array. WebGL creation supplies this object.
- Audio `!`: `moire/src/main.ts:399` kit output. `voices()` returns a voice only when the output exists.
- `null!`: `moire/src/main.ts:94` programs, scene target, bloom chain, and vertex array; line 511 context-restoration program and scene resets. Build allocates each before use while runtime values stay `null`.
- Frame check remains open.

## QA sweep 2026-12-09

The in-app pane load is not clean: stale `<link rel="modulepreload">` entries still point at removed JS files (moire/veil.js). `dist/main.js` loads, but the 404s fail the clean-console gate. Remove the stale preload links, then re-run the frame check.

## Summary of Changes

Closed after the preload cleanup: removed the stale modulepreload links to deleted JS files, re-ran the in-app pane frame check, clean console and rendered canvas.
