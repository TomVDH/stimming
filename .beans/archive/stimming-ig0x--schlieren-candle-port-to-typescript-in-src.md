---
# stimming-ig0x
title: 'Schlieren candle: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:schlieren
created_at: 2026-12-07T18:32:34Z
updated_at: 2026-12-14T20:08:32Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Inline module in schlieren/index.html to schlieren/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in schlieren
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp.mjs schlieren`: `SAME 1167 lines`, 0 diffs.
- `npx tsc -p schlieren/tsconfig.json --noEmit`: exit 0, 0 errors.
- `as` at line 14: DOM stage lookup guaranteed by the page HTML.
- `as` at line 32: source choice boundary from the bar string value to `Source`.
- `as` at line 62: settings boundary from the stored value union.
- `as` at lines 68 and 70: WebGL context and DOM failure-element boundaries.
- `as` at lines 77, 80, 98, 102, 111, 118 and 126: WebGL shader, log, program, texture, framebuffer and vertex-array boundaries.
- `as` at lines 783, 796, 806, 862 and 874: audio output boundary, non-null after audio setup.
- `as` at line 784: audio noise-buffer boundary, guarded by `live()` before sound calls.
- `as` at lines 964, 965, 1006, 1019 and 1063: numeric settings boundaries.
- `as` at lines 998 and 999: colour tuples at the `linFit` return boundary; line 999 has three casts.
- `as` at line 1003: filter setting boundary to `Filter`.
- `!` at line 575: `cfg` keeps its null initial value; `layout()` sets it before simulation or rendering.
- `!` at line 576: five non-null assertions keep null initial values for `curl`, `div`, `tHat`, `tBack` and `grad`; `build()` sets them before use.
- `let x!: T`: none.
- Guards added: none. Existing runtime guards remain unchanged.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
