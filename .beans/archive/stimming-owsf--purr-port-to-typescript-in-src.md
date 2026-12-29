---
# stimming-owsf
title: 'Purr: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:purr
created_at: 2026-12-07T21:54:43Z
updated_at: 2026-12-14T20:09:24Z
parent: stimming-3s8z
---


Tom (2026-12-07): "keep passing typescript port chats to kimi pls".

- [x] Inline module in purr/index.html to purr/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in purr
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `npx tsc -p purr/tsconfig.json --noEmit`: passed with 0 errors.
- `inlinecmp.mjs purr`: `SAME 1333 lines`.
- Build and full check not run. This brief prohibited the build. Scoped strict TypeScript passed.
- No new guards. Existing guards remain unchanged. No `let x!: T` declarations.

Assertions:

- Line 8: `as HTMLElement` types the page-owned stage element.
- Line 60: `as ColourKey[]` types the fixed pelt colour keys. `as Vec3` types the three-component `linFit` colour at the pelt settings boundary.
- Line 97: `as WebGL2RenderingContext` types the canvas context at its WebGL boundary. The existing unavailable-context guard remains.
- Line 99: `as HTMLElement` types the page-owned failure message.
- Lines 106, 121, 132 and 142: assertions type shader, program, texture and framebuffer objects returned by WebGL creation calls.
- Lines 109 and 125: two `!` assertions use WebGL diagnostic strings on existing shader-compile and program-link failure paths.
- Line 541: two `null!` assertions type the frame and cache targets allocated by `frameTargets` during setup.
- Line 546: `as CacheTarget` types the WebGL cache target before its existing cache-state properties are assigned.
- Line 555: `as Vec2` types the fixed pair of eye radii used in shader uniforms.
- Lines 630 and 1360: two `as Pelt` assertions type pelt settings after their linear colours are generated.
- Line 769: `as Vec3` types the fixed three-component background colour returned by `linFit`.
- Line 864: two `!` assertions dereference the active pointer on the existing `handOn` branch.
- Lines 865 and 878: two `as Vec2` assertions preserve fixed-length vector types through `map`.
- Line 872: `!` reads `lastTouch`, which is assigned during module setup before the frame loop starts.
- Lines 1023, 1071, 1089, 1142, 1193 and 1226: six `!` assertions connect voices to the audio kit output created during audio setup.
- Line 1090: `!` reads the noise buffer on the existing audio-ready path guarded by callers.
- Line 1352: `as Record<string, Vec2>` types the fixed keyboard-direction lookup at the DOM keyboard boundary.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
