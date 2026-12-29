---
# stimming-lqzh
title: 'Ink Water: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:ink
created_at: 2026-12-07T08:25:35Z
updated_at: 2026-12-14T20:06:47Z
parent: stimming-3s8z
---


Tom (2026-12-07): 'get the kimis on porting smaller toys'.

- [x] Inline module in ink/index.html to ink/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in ink
- [x] Frame check, commit and push (Claude): pane check clean; commit/push verified in triage

## Report

Port step complete. `ink/src/` has `main.ts` and the local curl-noise declaration. Comparison: `SAME 953 lines`; `diff` is empty. `npm run build` passes. `npm run check` passes all 67 projects with 0 errors, including Ink.

No new runtime guards, `instanceof`, kind filters, `any`, `@ts-` comments or `let x!: T` declarations.

Non-null `!` assertions:
- `main.ts:31`: the `#ink` panel exists in `ink/index.html`.
- `main.ts:45`: the panel's failure line exists in `ink/index.html`.

`as` assertions:
- `main.ts:100-101`: stored ink and weight strings cross the local-storage boundary.
- `main.ts:120,122`: ink option keys and picked values cross the UI boundary.
- `main.ts:138`: the quality option crosses the UI boundary.
- `main.ts:169,217,258`: the live audio kit supplies its gain output.
- `main.ts:277`: the pinned TSL namespace supplies `interleavedGradientNoise`, absent from the installed types.
- `main.ts:282,290`: the pinned WebGPU backend supplies its backend flag and device, absent from the installed types.
- `main.ts:344`: the pinned WebGPU namespace supplies `Storage3DTexture`, absent from the installed types.
- `main.ts:367,369,586,652`: 3D texture nodes cross the TSL boundary with their runtime `sample` method.
- `main.ts:378,393,398,405,429,478,492,509,524,535,588,592`: void TSL callbacks cross the compute-pass boundary; their returned nodes support `.compute()`.
- `main.ts:560`: the write-only storage node crosses the texture-store boundary as a texture.
- `main.ts:573`: the pinned renderer supplies `compileComputeAsync`, absent from the installed types.
- `main.ts:644,647`: the shared colour helper returns its fixed RGB triple.
- `main.ts:691`: the fixed axis list crosses the vector-indexing boundary as a readonly tuple.
- `main.ts:816`: the toy's quality value crosses the shared pixel-ratio boundary.
- `main.ts:970`: pointer setup adds the timer and ink immediately after creating the press record.
- `main.ts:1003,1007,1011`: fixed three-component map results cross the vector tuple boundary.

Open: Claude frame check, review, commit and push.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
