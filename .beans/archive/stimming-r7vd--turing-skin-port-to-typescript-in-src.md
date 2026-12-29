---
# stimming-r7vd
title: 'Turing skin: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:turing
created_at: 2026-12-07T18:32:34Z
updated_at: 2026-12-14T20:13:52Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Inline module in turing/index.html to turing/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in turing
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp.mjs turing`: `SAME 1090 lines`, 0 diffs.
- `npx tsc -p turing/tsconfig.json --noEmit`: exit 0, 0 errors.
- Line 20: `!` asserts the stage element guaranteed by `turing/index.html`.
- Lines 76, 77, 78, 79: `as string` and `as number` type persisted settings at the shell boundary.
- Line 84: `!` asserts WebGL2 context creation before the existing failure guard.
- Line 86: `as HTMLElement` types the guaranteed failure element at the DOM boundary.
- Line 91: existing `if (!gl)` guard retained for the WebGL2 failure path. No guards added.
- Lines 106, 116, 140, 155, 165, 676: `!` asserts WebGL texture, framebuffer, shader, program, vertex array and buffer creation during setup.
- Lines 143, 159: `!` asserts WebGL shader and program info logs on their compile and link failure paths.
- Line 155: `as Program` adds the toy's uniform lookup method to the WebGL program boundary type.
- Lines 467, 512: `null!` keeps the original null initial values for programs and render targets assigned during setup.
- Line 474: `as Error` reads the message from the caught shader build error without changing runtime behavior.
- Lines 751, 784, 823, 844: `!` asserts the audio kit output after the existing audio availability guards.
- Lines 912, 913, 914, 915, 916, 917, 918, 919: tuple casts at WebGL uniform spread boundaries preserve the palette values and argument order.
- Lines 1091, 1110: `!` asserts the slider handle guaranteed by the bar specification.
- No `any`, `@ts-ignore`, `@ts-expect-error`, new `instanceof` or kind filters added.
- Open: frame check, commit and push.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
