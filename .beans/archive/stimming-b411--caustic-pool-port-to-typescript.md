---
# stimming-b411
title: 'Caustic pool: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:pool
created_at: 2026-12-07T04:35:31Z
updated_at: 2026-12-14T20:06:33Z
parent: stimming-3s8z
---


Tom, 2026-12-06: "Yes, start them" (Gas giant, Tornado, Pool). Gemini ports it. The next group in docs/plans/ts-shared-fx.md Track B, the port step only. Main shelf, A tier, one inline script (the small intro script stays inline). Standard: docs/standards/typescript.md.

- [x] Main inline script moved to src/main.ts; index.html loads ./dist/main.js
- [x] pool/tsconfig.json
- [x] npm run build and npm run check: 0 errors for the toy
- [x] The ports.md row
- [x] Logic check (Claude): type-stripped src matches HEAD's inline script
- [x] Frame check in the in-app pane (Claude): first frame, 0 errors, 0 404s (pane hidden: no still)
- [x] Review and commit (Claude)



## Report

Port complete (port step only, uncommitted). `pool/src/` has 1 file: `main.ts` (2,606 lines). `pool/index.html` swaps only the first inline module script for `<script type="module" src="./dist/main.js"></script>` and keeps the second inline intro script, importmap, and all three modulepreload lines unchanged. `pool/tsconfig.json` is a copy of `launch/tsconfig.json`. Row 17 of `docs/plans/ports.md` is updated.

Strict errors fixed: 727 to 0. No `any`, no definite-assignment markers, no suppressions, no new filters.

Non-null assertions (`!`), guaranteed DOM lookups only (`pool/index.html:64-66`):
- `main.ts:54`: `document.getElementById('stage')!` and `panel.querySelector('canvas')!`.
- `main.ts:2570`: `panel.querySelector<HTMLElement>('.fail')!`.

Assertions (`as`), setup values, boundaries, and `as const` only:
- `main.ts:315`: `T = null as unknown as typeof ToneNS` (setup value; assigned in `voices()` immediately before `buildVoices()`, the only reader).
- `main.ts:1315-1317`: `gl = null as unknown as WebGL2RenderingContext`, `P = null as unknown as Programs`, `foam = [null, null] as unknown as Target[]`, `sim = [null, null] as unknown as Target[]`, `caus = null as unknown as Target`, `probeT = null as unknown as Target` (setup values keeping HEAD's initial values; `initGL()` and `allocPool()` populate all six before `ready = true`, and `freeTarget` accepts `null`).
- `main.ts:27`: `as const` on `['ball', 'anvil', 'bell']` and `store.get(THING_KEY) as ThingId` at the `localStorage` boundary (guarded by `.includes`).
- `main.ts:145`: `Object.keys(POOLS) as PoolId[]` (`Object.keys` widens to `string[]`).
- `main.ts:146,1937,2514,2515`: shell choice values narrowed to `PoolId` / `ThingId` (guarded by `mode === 'throw'` and `!POOLS[id as PoolId]`).
- `main.ts:1378`: `gl.getExtension('KHR_parallel_shader_compile') as ParallelShaderCompile | null` (WebGL extension boundary).
- `main.ts:1425`: dynamic WebGL uniform method lookup `gl[('uniform' + type) as ...]` in `setU`.
- `main.ts:1874`: `waterline(p as PoolObj)` inside `p.L || waterline(p as PoolObj)` (only evaluated when `p.L` is falsy, i.e. `PoolObj`; every `Petal` has `L >= 0.007 > 0`).
- `main.ts:2495,2572`: `as const` on pointer event name and action verb tuples.
- `main.ts:2544,2550`: `e.target as Element` before `.closest?.(...)` on `keydown`.

Guards and narrowing (all on paths that cannot happen, or equivalent to HEAD):
- `main.ts:332-333` (`buildVoices`): `const out = kit.out; if (!out) return null;` (`voices()` calls `kit.tone()` only after `kit.live()` succeeds, which guarantees `kit.out`).
- `main.ts:365` (`voice`): `if (!V) throw new Error('Pool: voices not ready');` (all 6 callers return early unless `voices()` returned non-null `V`).
- `main.ts:401,412,421,430,444,457,467,1885`: `|| !kit.ac` (and `|| !V` where `V` is read directly) right after `voices()` (`voices()` returns truthy only when both `kit.live()` and `V` are non-null).
- `main.ts:1327,1333` (`compile`): `if (!s) throw` and `if (!p) throw` on `createShader` / `createProgram` (caught by `boot()` and `webglcontextrestored`).
- `main.ts:1374-1376` (`initGL`): local `ctx` before assigning `gl = ctx` (same `unsupported` throw).
- `main.ts:1397-1398` (`initGL`): `const info = gl.getActiveUniform(q.p, i); if (!info) continue;` (unreachable for `0 <= i < ACTIVE_UNIFORMS` on a linked program).
- `main.ts:1940,2571` (`setTool`, `failed`): `if (ui.choice)` (always present since `initPage` declares `bar.choice`).
- `main.ts:2392` (`pinchMove`): `if (!pinch) return;` (only caller checks `if (pinch && touches.size === 2)`).
- `main.ts:2589` (`boot`): `if (!(err instanceof Error) || err.message !== 'unsupported')` (equivalent to `err.message !== 'unsupported'`).

Compare and checks:
- `inlinecmp.mjs`: diff between `old.js` and `new.js` contains only the listed guards.
- `npm run build`: passed, produced `pool/dist/main.js` (93.6 kb).
- `npm run check`: `ok pool/tsconfig.json` (0 errors in pool).

Open: Claude logic check, frame check, review, and commit.

Fix 1: initial values and the stepCuts radius restored.

## Summary of Changes

- pool/src/main.ts holds the toy's inline module script, typed under strict; index.html loads ./dist/main.js; the six-line intro script stays inline.
- Logic check: type-stripped src matches HEAD except guards on paths that cannot happen. Claude's review sent one fix: restore seven initial values and HEAD's stepCuts radius (Fix 1).
- Frame check: stim:first-frame, 0 console errors, 0 404s (pane hidden, no still).
