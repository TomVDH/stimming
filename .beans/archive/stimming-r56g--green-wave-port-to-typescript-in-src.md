---
# stimming-r56g
title: 'Green wave: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:greenwave
created_at: 2026-12-07T22:18:43Z
updated_at: 2026-12-14T20:12:43Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] greenwave/*.js moved to greenwave/src/*.ts; greenwave/index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in greenwave
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `npx tsc -p greenwave/tsconfig.json --noEmit`: 0 errors.
- `node tools/portcmp.mjs greenwave`: 4 of 4 files the same; clean.
- `greenwave/src/main.ts:25`: `as HTMLElement` at the stage DOM lookup guaranteed by the page.
- `greenwave/src/main.ts:26`: `as HTMLElement` at the failure-message DOM lookup guaranteed by the page.
- `greenwave/src/main.ts:70`: six `null!` setup values for the renderer, composer, bloom pass, grade pass, scene and camera. `setup()` assigns them before drawing.
- `greenwave/src/main.ts:175`: `!` on the signal-height lookup. `light()` returns only 0, 1 or 2, matching all three entries.
- `greenwave/src/main.ts:305`: `as PointerEvent` at the DOM listener boundary. All three registered events carry `pointerId`.
- `greenwave/src/scene.ts:28`: two `as CanvasRenderingContext2D` casts at the canvas 2D context boundaries.
- `greenwave/src/scene.ts:106`: `as CanvasRenderingContext2D` at the canvas 2D context boundary.
- `greenwave/src/sound.ts:58`: `as AudioNode` at the audio-kit boundary. `ensureBus()` runs only after `kit.live()` returns a context with its output ready.
- No `let x!: T` declarations and no new guards.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
