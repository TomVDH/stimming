---
# stimming-tpof
title: 'Tornado alley: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:tornado
created_at: 2026-12-07T04:35:31Z
updated_at: 2026-12-14T20:10:49Z
parent: stimming-3s8z
---


Tom, 2026-12-06: "Yes, start them" (Gas giant, Tornado, Pool). Kimi 1 ports it. The next group in docs/plans/ts-shared-fx.md Track B, the port step only. Main shelf, S tier. Sixteen modules that main.js loads move to src/; lab.js and the spike pages stay JavaScript. Standard: docs/standards/typescript.md.

- [x] main.js and the fifteen modules it imports move to src/*.ts; index.html loads ./dist/main.js
- [x] tornado/tsconfig.json and src/README.md
- [x] npm run build and npm run check: 0 errors for the toy
- [x] Logic check (Claude): type-stripped src matches HEAD's files
- [x] Frame check in the in-app pane (Claude): first frame, 0 script errors (pane hidden: no still)
- [x] Review (Claude, after Gemini finished the port), then commit (Claude)

Hand-over, 2026-12-06: Kimi 1 hit its usage limit with 6 type errors left; all 16 files match HEAD after type stripping. Gemini finishes the port (Tom: "gemini has usage still").



## Report

Finished by Gemini after Kimi 1's hand-over (6 errors left, no report). All 16 modules live in `tornado/src/*.ts`, the 16 old `tornado/*.js` files are removed, `tornado/index.html` loads `./dist/main.js`, `tornado/tsconfig.json` and `tornado/src/README.md` are in place, and `lab.js` / `spike-*` / `flip/` are untouched.

### Verification
- `toycmp.mjs`: `same 16 of 16`, `diff -ru` empty (zero runtime changes, zero added guards).
- `npm run build`: `tornado/dist/main.js` 380.0kb (`import('./bench.js')` inlined cleanly into the bundle).
- `npm run check`: `ok tornado/tsconfig.json` (54 projects, 0 errors).

### Gemini's 6 fixes (type-only)
1. `tornado/src/main.ts:39`: added `glass?: number | boolean; defocus?: number; grain?: number;` to `EnvState`.
2. `tornado/src/main.ts:88`: narrowed `Actions['look']` param `v` from `number | boolean | string | undefined` to `number | boolean | string` (every caller passes a defined value; L2370 ends in `?? 0`). Fixes L2320-2322.
3. `tornado/src/main.ts:2317`: narrowed `LOOK` values from `string` to `'glass' | 'wet' | 'fog' | 'defocus' | 'grain'` so `S[LOOK[id]]` at L2370 has type `number | boolean | undefined` instead of including `number[] | Record<string, boolean>`. Fixes L2370.
4. `tornado/src/main.ts:2471`: typed `hold: (v: unknown) => ...` and `passAll: (v: unknown) => ...` on `window.__qa`. Fixes L2471 (2 errors).
5. `tornado/src/bench.ts:14`: narrowed `BenchApi['act']['look']` param `w` from `boolean | undefined` to `boolean` (only called at `bench.ts:66` with `true`/`false`) to match `Actions['look']`.

### Whole-port audit (all 16 files in `tornado/src/`)
- Guards added: 0 (confirmed by empty `toycmp` diff).
- `let x!: T` markers: 0.
- `any` / `@ts-` directives: 0.
- Files with zero casts and zero `!`: `bench.ts`, `damage.ts`, `farm.ts`, `funnel.ts`, `infra.ts`, `line.ts`, `plain.ts`, `road.ts`, `traffic.ts`, `vshape.ts`, `wheat.ts`.

Non-null assertions (`!`, 2 total):
- `main.ts:58` (`document.getElementById('stage')!`): static `#stage` element in `index.html`.
- `main.ts:1596` (`stage.querySelector<HTMLElement>('.fail')!`): static `.fail` element inside `#stage` in `index.html`.

`as` casts by file:
- `benchmode.ts:7` (`mem.get(k) as string`): immediately guarded by `mem.has(k)`.
- `main.ts:160,164` (`'choice' as const`, `'slider' as const`): narrow `flatMap` bar-item literals to discriminated union tags.
- `main.ts:1545` (`{ ... } as FunState`): initial `fun` object literal; remaining `far*` fields are populated in `funnelPass`/`bakeFar` before read.
- `main.ts:1550` (`null as unknown as Env`): keeps HEAD's `let env = null` initial value; assigned at L1567 before any read or `throw err`.
- `main.ts:1567-1593` (`await environmentReady(...) as unknown as Env`): boundary cast for untyped JS `shared/environment.js`.
- `main.ts:1592` (`envU as unknown as Record<string, () => number | number[]>`): boundary cast for `shared/environment.js` uniform map (`envU` includes `Float32Array` getters).
- `main.ts:1591,1706,1929-1931,1935-1936,1969,1974,2012-2013,2020,2026,2028,2459` (`fun.{A,B,farA,farB,farC} as Target`): targets are allocated together in `funnelPass` (L1959-1960) before `fun.on = true` or any pass/read; `syncTime` (L2459) runs `funnelPass`/`env.draw` first.
- `main.ts:1958` (`fun[k] as Target | null`): dynamic key indexing over `['A','B','farA','farB','farC']` into `FunState`.
- `main.ts:1727` (`{} as Record<string, UniformBinding[]>`, `name as string` x2): `Proxy` target and string-keyed uniform lookup.
- `main.ts:1734` (`{} as Record<...>`, `gl as unknown as Record<...>`, `fn as string`): dynamic `gl[fn]` uniform setter proxy.
- `main.ts:1738` (`fun.prog as FunPair`): `funDraw` is only called from `bakeFar`/`funnelPass` after `if (!fun.prog || !visible) return;`.
- `main.ts:1754` (`(...) as string`): fallback chain ends in `'tube'`, narrowing `ui.setting('funnelMode')?.value` union.
- `main.ts:1852,2002` (`pk[k] as Float32Array`): dynamic indexing over `['A'..'F']` on `PackState`.
- `main.ts:2086` (`t.goal as { x: number; z: number }`): `walkTo` is only called at L2072 inside `if (t.goal)`.
- `main.ts:2353,2391` (`new URLSearchParams(location.search) as QueryParams`): narrows `.get()` to `string` for `qs.has(k) ? qs.get(k)` branches (note: L2363/2365/2367 call `.get()` without `.has()` and rely on `||` fallback where `null` is falsy).
- `main.ts:2427` (`gl.createQuery() as WebGLQuery`): WebGL2 timer query boundary inside `EXT_disjoint_timer_query_webgl2`.
- `pane.ts:111,114` (`B as Target`): `B` is allocated alongside `A` at L95 whenever `!A || size changed`.
- `vdraw.ts:290,434,441,469` (`as const`): tuple/literal narrowing for kind/group loops.
- `vdraw.ts:293` (`as [Float32Array, number][]`): tuple array for VAO attribute upload loop.
- `vdraw.ts:311` (`HULLS[k].find(x => x.id === 2) as Hull`): every vehicle kind in `vshape.ts` has a cab hull with `id: 2`.
- `vdraw.ts:356` (`gl.getActiveUniform(P.p, i) as WebGLActiveInfo`): WebGL2 boundary for `0 <= i < ACTIVE_UNIFORMS`.
- `vdraw.ts:398,451,468` (`uniforms.uSun() as number[] | Float32Array`, `uniforms.uYaw() as number`): narrow `Record<string, () => UniformValue>` getters at known keys.
- `vdraw.ts:434` (`ms as Parameters<typeof free>[1]`): `shared/gl.js` `free()` accepts `MsTarget | null` at runtime (`color`/`depth`/`fb`), narrower TS signature from JS types.
- `vdraw.ts:473,525,526,544` (`ms as MsTarget`, `out[g][share] as Target`): `ms` and `out` are allocated in `draw` at L440-441 before use; L544 is guarded by `has[g] && out[g][share]`.
- `vmesh.ts:75` (`{ pl: { n, id: 0, skip: true }, p } as Face`): start-cube faces omit `w` and are always skipped in `addPiece` (`skip: true`).
- `vmesh.ts:108` (`{ pos: [], nrm: [], id: [], cup: [] } as unknown as MeshSink`): methods `tri` and `fan` are attached immediately on L109 and L117 before return.
- `vmesh.ts:134` (`f.pl.id as number`): every non-skipped plane in `pieceFaces` has a numeric `id`.

### Catch outside allowed files (for Claude)
- `tests/vhit.mjs:4-5` and `tests/vmesh.test.mjs:3-4` still import `../tornado/vshape.js` and `../tornado/vmesh.js`, which were moved to `tornado/src/` and deleted. Updating them to `../tornado/src/vshape.ts` and `../tornado/src/vmesh.ts` will also require `tornado/src/vmesh.ts:4` to import `'./vshape.ts'` (matching `fruit/src/` and `doner/src/`, already enabled by `allowImportingTsExtensions: true` in `tornado/tsconfig.json`) so Node's native TS runner can resolve it.

## Summary of Changes

- Sixteen modules moved to tornado/src/*.ts under strict; lab.js and the spike pages stay JavaScript; index.html loads ./dist/main.js; tsconfig.json and src/README.md added. Kimi 1 did the port; Gemini fixed the last 6 errors after Kimi 1's usage ran out.
- Logic check: all 16 files match HEAD after type stripping. No guards.
- tests/vhit.mjs and tests/vmesh.test.mjs now import tornado/src/*.ts; vmesh.ts imports ./vshape.ts so Node runs it; 5 of 5 tests pass (Gemini's catch).
- Frame check: first frame, 0 script errors (pane hidden, no still).
- Left as is: docs/plans/render-assessment.md cites old tornado/*.js lines as dated findings; docs/inventory-stack.json updates on the next audit run.
- Commit: 38 files, pushed.
