---
# stimming-5ca5
title: 'Deep vent: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:deepvent
created_at: 2026-12-07T08:25:35Z
updated_at: 2026-12-14T20:10:48Z
parent: stimming-3s8z
---


Tom (2026-12-07): 'get the kimis on porting smaller toys'.

- [x] Inline module in deepvent/index.html to deepvent/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in deepvent
- [x] Frame check, commit and push (Claude): pane check clean; commit/push verified in triage

## Report

Port step complete. Comparison: `SAME 1031 lines`; `diff` is empty. `npm run build` passes. `npm run check` passes all 66 projects with 0 errors, including Deepvent.

No new runtime guards, `instanceof`, kind filters, `any`, `@ts-` comments or `let x!: T` declarations.

Non-null `!` assertions:
- `main.ts:9-11`: the stage, canvas and failure line exist in `deepvent/index.html`.

`as` assertions:
- `main.ts:465`: WebGL context, linked programs, vertex arrays and texture cross setup boundaries while keeping their `null` initial values.
- `main.ts:466`: the camera crosses the fit setup boundary while keeping its `null` initial value.
- `main.ts:606`: the browser supplies the WebGL2 context; the existing guard handles failure.
- `main.ts:812`: pointer setup adds the timer immediately after creating the press record.
- `main.ts:855,857`: keyboard lookup objects cross the DOM key boundary as numeric records.
- `main.ts:865`: the keyboard event target crosses the DOM boundary as `Element`.
- `main.ts:892,894,899,923`: the live audio kit supplies its gain output.
- `main.ts:949`: context-loss callbacks keep the existing `null` values for the context and programs.
- `main.ts:950`: context restoration keeps the snow vertex array's existing `null` value before setup.

Open: Claude frame check, review, commit and push.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
