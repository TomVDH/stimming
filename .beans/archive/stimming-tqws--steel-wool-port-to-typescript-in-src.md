---
# stimming-tqws
title: 'Steel wool: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:steelwool
created_at: 2026-12-07T20:42:36Z
updated_at: 2026-12-14T20:12:39Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Inline module in steelwool/index.html to steelwool/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in steelwool
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp`: `SAME 1321 lines`, 0 diffs.
- `tsc`: `npx tsc -p steelwool/tsconfig.json --noEmit` exited 0 with 0 errors.
- Line 18: DOM non-null assertion on `#stage`, guaranteed by the page HTML.
- Line 33: `v as GradeKey`, shell choice values at the settings boundary.
- Line 64: WebGL context assertion, with the existing runtime support guard retained.
- Line 66: DOM non-null assertion on `.fail`, guaranteed by the page HTML.
- Line 72: WebGL shader assertion for the creation API boundary.
- Line 75: non-null assertion on the shader info log used by the existing compile failure path.
- Line 79: WebGL program assertion including its attached uniform lookup method.
- Line 83: non-null assertion on the program info log used by the existing link failure path.
- Lines 90 and 100: WebGL texture and framebuffer assertions for creation API boundaries.
- Line 122: `linFit` result asserted as `Vec3` at the shared colour conversion boundary, preserving spread calls.
- Line 179: definite assignment declarations `let x!: number` and `y!: number`; the existing `do` loop assigns both before use.
- Line 255: `pad` and `burn` use `null!` setup values; `newPad` initializes both before frame or input use.
- Line 614: WebGL vertex array assertion for the creation API boundary.
- Line 619: `tP0`, `tP1`, `tDyn`, `fibreVao`, and `idxBuf` use `null!` setup values; pad upload initializes them before rendering.
- Line 654: WebGL vertex array and buffer assertions for creation API boundaries inside existing initialization.
- Lines 684 and 729: WebGL vertex array and buffer assertions for creation API boundaries.
- Line 810: non-null assertion on `burningPoint`, installed by `makeBurn` before return.
- Line 828: `hdr` uses a `null!` setup value; `resize` initializes it before rendering.
- Line 883: WebGL texture and uniform-name tuple assertion for the render binding boundary.
- Line 963: `bed` uses a `null!` setup value; existing audio guards prevent use before creation.
- Lines 977, 978, 996, 1014, and 1035: non-null assertions on `kit.out`; audio graph creation follows `audioKit` initialization.
- Line 1071: non-null assertion on `alive`, installed by `makeBurn` before return.
- Lines 1085 and 1213: non-null assertions on `step`, installed by `makeBurn` before return.
- Lines 1121 and 1212: non-null assertions on `touch`, installed by `makeBurn` before return.
- Guards added: none.
- `any`, `@ts-ignore`, `@ts-expect-error`, new `instanceof`, and kind filters added: none.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
