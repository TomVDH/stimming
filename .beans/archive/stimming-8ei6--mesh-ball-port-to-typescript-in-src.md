---
# stimming-8ei6
title: 'Mesh ball: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:meshball
created_at: 2026-12-07T09:07:57Z
updated_at: 2026-12-14T20:08:34Z
parent: stimming-3s8z
---


Tom (2026-12-07): 'get the kimis on porting smaller toys'.

- [x] Inline module in meshball/index.html to meshball/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in meshball
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp.mjs meshball`: `SAME 1008 lines`.
- `npx tsc -p meshball/tsconfig.json --noEmit`: exit 0, 0 errors.
- `meshball/index.html` retains the importmap and replaces only the inline module with `./dist/main.js`.
- `meshball/tsconfig.json` matches `fakecash/tsconfig.json`.
- No `any`, `@ts-ignore`, `@ts-expect-error`, or `let x!: T` declarations.

### Assertions

- Line 18: `!` on the stage lookup, guaranteed by the page HTML.
- Line 78: `!` on the WebGL2 context, with the existing failure guard retained on line 79.
- Line 80: `!` on the failure element lookup, guaranteed by the page HTML.
- Line 89: `as WebGLShader` at shader creation, a WebGL boundary.
- Line 92: `as string` on the shader info log used as an error message.
- Line 105: `as Program` for the program's uniform lookup property, a WebGL boundary.
- Line 109: `as string` on the program info log used as an error message.
- Line 457: `null as unknown as Hdr` preserves the initial null before `makeHdr` sets the render target.
- Line 501: `null as Float32Array | null` preserves the initial null before `buildCells` allocates the cell buffer.
- Lines 609, 625, 682: `as GainNode` for the audio kit output, a WebAudio boundary.
- Line 610: `as AudioBuffer` for the noise duration after the existing sound guards.
- Line 700: `as Vec3` for the shared colour conversion result.
- Line 701: `{} as Col` preserves the initial object before `applyGoo` fills it.
- Line 833: `as Float32Array` because `buildCells` runs before `placeBubbles`.
- Lines 885 and 886: `as Vec3` for fixed three-component WebGL uniform spreads.
- Line 1019: `as Press[]` after the existing `filter(Boolean)` removes empty palm presses.
- Line 1044: `!` on the choice control, guaranteed by the bar spec.
- Line 1047: `!` on the slider control, guaranteed by the bar spec.

### Guards

No guards added. All existing guards remain unchanged.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
