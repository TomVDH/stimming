---
# stimming-r4st
title: 'Wind farm: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:windfarm
created_at: 2026-12-07T05:56:09Z
updated_at: 2026-12-14T20:08:55Z
parent: stimming-3s8z
---


Tom (2026-12-06): "Yes, start them" (Broodsnijder, then Wind farm).

- [x] Inline module in windfarm/index.html to windfarm/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json; blockout.html and qa.mjs stay as they are
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in windfarm
- [x] Docs, frame check, commit and push

## Report

Ported Wind farm (`windfarm/`) inline module script from `windfarm/index.html` to `windfarm/src/main.ts`, replaced the inline `<script type="module">` with `<script type="module" src="./dist/main.js"></script>`, and added `windfarm/tsconfig.json`. Left `blockout.html` and `qa.mjs` untouched.

### Checks
- `inlinecmp.mjs`: `SAME 1694 lines`, `diff -u` empty (0 logic differences, 0 guards).
- `npm run build`: built `windfarm/dist/main.js` (67 KB).
- `npm run check`: `ok windfarm/tsconfig.json` (0 errors in `windfarm`; `shared/tsconfig.json` has an unrelated pre-existing error in `shared/catalog/card.ts` from another chat).
- No `any`, no `@ts-` comments, no guards in `windfarm/src/main.ts`.

### `let x!: T`, casts (`as`), and non-null assertions (`!`) in `windfarm/src/main.ts`
- `let x!: T` (1):
  - L17: `let markReady!: () => void;` (assigned synchronously inside the `new Promise` executor on L18; keeps HEAD declaration).
- Setup `null as unknown as T` initializers (3, preserve HEAD `= null` initial values):
  - L813: `sceneRT = null as unknown as THREE.WebGLRenderTarget` (populated immediately on L819 by `makeSceneRT(2, 2)`).
  - L1007: `shot = null as unknown as Shot` (populated by `resize()` -> `aimCamera()` before any event handler reads `shot.f`).
  - L1225: `T = null as unknown as typeof import("tone")` (assigned `T = m` right before `buildVoices()` is called).
- Boundary `as` casts (18):
  - L40: `saved("lbox") as string` (`Array<string>.includes` with `string | null`, preserves HEAD expression).
  - L70: `saved("tune") as string` (`JSON.parse` with `string | null`, preserves HEAD `JSON.parse(null) || {}` fallback).
  - L418 (4), L422 (5): `n as [Vec3, Vec3, Vec3]` / `n as [Vec3, Vec3, Vec3, Vec3]` / `n as Vec3` inside `tri` and `quad` after `Array.isArray(n[0])` runtime check (TS cannot narrow tuple union via element check).
  - L570: `stage.querySelector(".fail") as HTMLElement` (static fallback `<p class="fail">` element for `.hidden = false`).
  - L785 (2): `lightGeo.attributes.position.array as Float32Array` and `lightGeo.attributes.aKind.array as Float32Array` (Three.js `TypedArray` boundary for `.slice()` / `Float32Array.set()`).
  - L1523, L1526, L1544: `TUNE[k] as unknown as string` (DOM `HTMLInputElement.value` string assignment of numeric tuning value, preserves HEAD implicit string coercion without changing JS).
  - L1534: `e.target as Element` (click handler event target boundary for `.closest("button")`).
- Non-null assertions `!` (9):
  - L37: `+saved("wind")!` (coerces `null` to `0`, immediately checked by `saved("wind") == null || isNaN(v)`).
  - L564: `document.getElementById("stage")!` (static `#stage` element).
  - L1237: `kit.out!` (inside `buildVoices()`, called only when `kit.live()` succeeded).
  - L1286, L1314, L1335: `kit.ac!` (inside `voicesStep`, `gustSound`, `thunder` after `if (!v) return`, where `kit.live()` guarantees `kit.ac`).
  - L1386: `ui.choice!` (bar spec defines `choice`).
  - L1522 (2): `row.querySelector("input")!` and `row.querySelector("output")!` (static `row.innerHTML` template on L1521).

## Summary of Changes

- Gemini moved the inline module to `windfarm/src/main.ts`; Claude checked and committed. `blockout.html` and `qa.mjs` stay as they were.
- Check (Claude): inlinecmp 1694 lines same; `npx tsc -p windfarm/tsconfig.json` 0 errors. The page loads `dist/main.js` (200) and draws (138 draw calls in 1.5 s); no script errors. The toy sets no first-frame mark, at HEAD too.
- `docs/plans/flarestack.md` points its two copy sources at `windfarm/src/main.ts`.
