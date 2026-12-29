---
# stimming-kejc
title: 'Glow paper: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:glow
created_at: 2026-12-07T08:25:35Z
updated_at: 2026-12-14T20:10:02Z
parent: stimming-3s8z
---


Tom (2026-12-07): 'get the kimis on porting smaller toys'.

- [x] Inline module in glow/index.html to glow/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in glow
- [x] Frame check, commit and push (Claude)

## Report

Port step complete. One source file. Strict errors fixed. No `any`, `@ts-` comments, or new guards.

Assertions:

- `main.ts:6`, `let markReady!: () => void`: the promise executor assigns it synchronously.
- `main.ts:22`, `string`: the null check guarantees the stored fade value.
- `main.ts:55`, `Triple`: `linFit` returns three colour components.
- `main.ts:64`, `getElementById('stage')!`: the page guarantees `#stage`.
- `main.ts:68`, `WebGL2RenderingContext`: the existing `if (!gl) fail()` handles runtime failure.
- `main.ts:69`, `HTMLElement`: the page guarantees `.fail`.
- `main.ts:129,131,139,173,179`: WebGL program, shader, active-uniform, texture, and framebuffer setup boundaries. Existing error paths handle creation failure.
- `main.ts:130`, `as const`: shader type and source form fixed tuples.
- `main.ts:417,422`, two `Target` casts: `resize` assigns `frame` before rendering.
- `main.ts:511`, `null as unknown as typeof import('tone')`: lazy Tone setup keeps its null initial value.
- `main.ts:527,538,540`, three `GainNode` casts: `kit.live()` guarantees the audio output.
- `main.ts:547,557,562,566`, four `AudioContext` casts: each path checks live audio state first.

Comparison: `SAME 749 lines`; `diff` is empty. `npm run build` passed. `npm run check` reports 0 errors in glow. The full run has unrelated failures in harmono and planetarium.

Open: frame check, review, commit, and push. No browser, server, commit, or push.
