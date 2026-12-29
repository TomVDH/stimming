---
# stimming-a3bw
title: 'Epicycles: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:epicycles
created_at: 2026-12-07T22:18:43Z
updated_at: 2026-12-14T20:10:04Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] epicycles/*.js moved to epicycles/src/*.ts; epicycles/index.html loads ./dist/main.js; test import updated
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in epicycles; test passes
- [x] Frame check in the in-app pane (2026-12-09: stale modulepreload links removed, clean console, canvas renders)

## Report

- `node tools/portcmp.mjs epicycles`: 4 of 4 files the same, clean.
- `npx tsc -p epicycles/tsconfig.json --noEmit`: exit 0, 0 errors.
- `node --test tests/epicycles-fourier.test.mjs`: 5 tests passed, 0 failed.

### Casts

- `epicycles/src/main.ts:14`: `as HTMLElement` for the stage element guaranteed by the page.
- `epicycles/src/main.ts:15`: `as HTMLElement` for the failure element guaranteed by the page.
- `epicycles/src/main.ts:45`: `as { __ep?: EpQA }` for the QA browser global.
- `epicycles/src/main.ts:364`: `as EventListener` for three DOM pointer event names.

### Non-null assertions

- `epicycles/src/fourier.ts:193`: `s.d!` because star and heart samples return before the SVG path branch.
- `epicycles/src/main.ts:212`: `guide!.length` because `setShape()` sets guide with spec before drawing.
- `epicycles/src/main.ts:214`: two `guide!` indexed reads for the same initialized guide.
- `epicycles/src/main.ts:337`: two `stroke!` uses because `pointer.moved` is set only after stroke creation.
- `epicycles/src/main.ts:338`: `stroke!.push()` for the same active stroke.
- `epicycles/src/main.ts:354`: `stroke!` because `wasStroke` is true only after stroke creation.
- `epicycles/src/main.ts:404`: `gl!.finish()` because `setup()` throws when context creation fails.
- `epicycles/src/sound.ts:43`: `kit.out!` because a live audio context guarantees the kit output.
- `epicycles/src/sound.ts:82`: `tone!` because the preceding branch starts a missing tone.
- `epicycles/src/sound.ts:83`: `tone!` for the second oscillator after tone startup.
- `epicycles/src/sound.ts:87`: `tone!` for the gain after tone startup.
- `epicycles/src/sound.ts:88`: `tone!` for the gain target after tone startup.
- `epicycles/src/sound.ts:117`: `kit.out!` because the live context guarantees the kit output.
- `epicycles/src/sound.ts:148`: `kit.out!` because the live context guarantees the kit output.

### Setup assertions and guards

- `epicycles/src/render.ts:135`: `null!` initializes the render target before the required resize.
- No `let x!: T` declarations added.
- No guards added.

DONE stimming-a3bw

## QA sweep 2026-12-09

The in-app pane load is not clean: stale `<link rel="modulepreload">` entries still point at removed JS files (epicycles/fourier.js, render.js, sound.js). `dist/main.js` loads, but the 404s fail the clean-console gate. Remove the stale preload links, then re-run the frame check.

## Summary of Changes

Closed after the preload cleanup: removed the stale modulepreload links to deleted JS files, re-ran the in-app pane frame check, clean console and rendered canvas.
