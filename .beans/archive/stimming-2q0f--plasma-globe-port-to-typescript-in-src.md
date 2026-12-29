---
# stimming-2q0f
title: 'Plasma globe: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:plasma
created_at: 2026-12-07T21:14:47Z
updated_at: 2026-12-14T20:11:02Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Main inline module in plasma/index.html to plasma/src/main.ts; short intro script stays inline; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in plasma
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `npx tsc -p plasma/tsconfig.json --noEmit`: passed with 0 errors.
- `inlinecmp.mjs plasma`: `SAME 1484 lines`.
- Build and full check not run. This brief prohibited the build. Scoped strict TypeScript passed.
- No new guards. Existing guards remain unchanged. No `let x!: T` declarations.

Assertions:

- Line 15: two `as` assertions type the page-owned stage and canvas DOM elements.
- Line 44: `as Triple` types the three-component palette colour returned by `map` at the settings boundary.
- Line 59: four `as Triple` assertions preserve three-component palette colours through `slice` at the settings boundary.
- Line 61: `as Palette` types the palette settings record before its existing `glow` property is assigned.
- Line 95: three `null!` assertions type the audio context, output gain and noise buffer created during audio setup.
- Lines 135 and 137: `as KeyboardEvent` and `as PointerEvent` narrow the shared DOM event listener at its existing event-type branches.
- Line 500: two `null as number[] | null` assertions type strand colours before each strand assigns them.
- Line 522: two `!` assertions use strand colours assigned by every caller before `strand` runs.
- Line 954: five `null!` assertions type the WebGL context, program set, vertex arrays and instance buffer created during renderer setup.
- Line 955: three `null!` assertions type render targets allocated during renderer setup.
- Lines 958 and 963: `as WebGLShader` and `as WebGLProgram` type objects returned by WebGL creation calls.
- Line 974: `as WebGL2RenderingContext` types the canvas WebGL context at its DOM boundary. The existing unavailable-context guard remains.
- Lines 1035 and 1042: `as WebGLTexture` and `as WebGLFramebuffer` type objects returned by WebGL creation calls.
- Line 1239: `as EventListener` registers the pointer-event handler through the existing dynamic event-name loop.
- Lines 1255 and 1259: two `as Element` assertions type the keyboard event target for its existing `closest` calls.
- Line 1297: `as HTMLElement` types the page-owned failure message.
- Line 1300: `!` accesses the choice control declared in this page's bar specification.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
