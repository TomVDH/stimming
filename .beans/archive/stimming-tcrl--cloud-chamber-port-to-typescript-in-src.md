---
# stimming-tcrl
title: 'Cloud chamber: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:chamber
created_at: 2026-12-07T08:25:35Z
updated_at: 2026-12-14T20:12:11Z
parent: stimming-3s8z
---


Tom (2026-12-07): 'get the kimis on porting smaller toys'.

- [x] Inline module in chamber/index.html to chamber/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in chamber
- [x] Frame check, commit and push (Claude)

## Report

Port step complete. One source file. Strict errors fixed. No `any`, `@ts-` comments, new guards, or setup declarations.

Assertions:

- `main.ts:23`, two `string` casts: storage supplies the saved source string.
- `main.ts:29`, `as const`: the shell requires the choice-row literal.
- `main.ts:55`, two `string` casts: `qs.has(k)` guarantees each query value.
- `main.ts:61`, `getElementById('stage')!`: the page guarantees `#stage`.
- `main.ts:65`, `WebGL2RenderingContext`: the existing `if (!gl) fail()` handles runtime failure.
- `main.ts:67`, `HTMLElement`: the page guarantees `.fail`.
- `main.ts:211,213,221,260,266`: WebGL program, shader, active-uniform, texture, and framebuffer setup boundaries. Creation failure follows existing error paths.
- `main.ts:212`, `as const`: shader type and source form fixed tuples.
- `main.ts:479,498,506`, three `AudioBuffer` casts: `kit.live()` guarantees the noise buffer.
- `main.ts:483,505,529`, three `GainNode` casts: `kit.live()` guarantees the audio output.

Comparison: `SAME 789 lines`; `diff` is empty. `npm run build` passed. `npm run check` reports 0 errors in chamber. The full run has unrelated failures in harmono and planetarium.

Open: frame check, review, commit, and push. No browser, server, commit, or push.
