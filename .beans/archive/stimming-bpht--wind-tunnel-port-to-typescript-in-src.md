---
# stimming-bpht
title: 'Wind tunnel: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:windtunnel
created_at: 2026-12-07T21:08:23Z
updated_at: 2026-12-14T20:09:08Z
parent: stimming-3s8z
---


Tom (2026-12-07): "delegate to the kimis for the continued port of our smaller toys".

- [x] Inline module in windtunnel/index.html to windtunnel/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in windtunnel
- [x] Frame check in the in-app pane (2026-12-09: clean console, canvas renders)

## Report

- `inlinecmp.mjs windtunnel`: `SAME 1361 lines`, 0 diffs.
- `npx tsc -p windtunnel/tsconfig.json --noEmit`: exit 0, 0 errors.
- Casts at `main.ts:40`, `main.ts:46`, `main.ts:62`, and `main.ts:63`: settings boundaries narrow shape, line set, and numeric values.
- Cast at `main.ts:70`: DOM boundary identifies the existing failure element.
- Cast at `main.ts:92`: WebGL boundary adds the uniform lookup method to the program.
- Casts at `main.ts:1027`, `main.ts:1028`, and `main.ts:1074`: shared colour output and mapped eye tuples satisfy WebGL vector boundaries.
- Non-null assertions at `main.ts:6`, `main.ts:68`, `main.ts:77`, `main.ts:80`, `main.ts:96`, `main.ts:103`, `main.ts:110`, `main.ts:680`, `main.ts:703`, and `main.ts:984`: page-owned DOM and WebGL setup values.
- Non-null assertion at `main.ts:677`: the preceding `Map.has` guard proves the cached value exists.
- Definite setup values at `main.ts:709`, `main.ts:746`, and `main.ts:1080`: `null!` preserves initial null before shape, field, and voice setup.
- Non-null assertions at `main.ts:886`: resize assigns the quality level's Jacobi count before simulation.
- Non-null assertions at `main.ts:1104`, `main.ts:1166`, and `main.ts:1184`: a live audio kit supplies its output gain.
- Non-null assertion at `main.ts:1167`: every caller guards `kit.noise` before creating a burst.
- Guards at `main.ts:69`, `main.ts:80`, and `main.ts:96`: existing WebGL capability, shader, and program failure paths.
- Guards at `main.ts:1131`, `main.ts:1172`, and `main.ts:1178`: existing audio availability paths.
- `let x!: T` declarations: none.

## Summary of Changes

Closed after the cheap QA sweep: npm run build passed, the in-app pane loaded the toy with a clean console and a rendered canvas.
