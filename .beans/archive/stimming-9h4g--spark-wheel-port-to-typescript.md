---
# stimming-9h4g
title: 'Spark wheel: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:spark
created_at: 2026-12-07T04:03:29Z
updated_at: 2026-12-14T20:10:15Z
parent: stimming-3s8z
---


Tom, 2026-12-06: "ok go" on Table cloth and Spark. Kimi 2 ports it. Track B item 9 of docs/plans/ts-shared-fx.md, the port step only. Main shelf toy, one inline script, TSL. Standard: docs/standards/typescript.md.

- [x] Inline script moved to src/main.ts; index.html loads ./dist/main.js
- [x] spark/tsconfig.json
- [x] npm run build and npm run check: 0 errors for the toy
- [x] Logic check (Claude): type-stripped src matches HEAD's inline script
- [x] Frame check in the in-app pane (Claude): first frame reached, 0 errors, 0 404s (pane hidden: no still)
- [x] Review (Gemini), then commit (Claude)

## Report

Port complete. `src/` has two files: `main.ts` and `curl-noise.d.ts`. The page keeps its importmap and modulepreload lines unchanged. No commit, server, browser or document edit.

Strict errors fixed: implicit parameter and collection types; nullable DOM values; tuple spreads; spark, launch, pointer and sound records; missing three.js 0.186.1 declarations. Spark now has zero errors. No `any`, `let x!: T`, non-null assertion, suppression or behaviour filter.

Type-only imports: `Three` from `three/webgpu`; `ComputeNode`, `Node`, `NodeRepresentation` and `ShaderNodeObject` from `three/tsl`. Dynamic imports keep their inferred module types. `curl-noise.d.ts` declares the missing addon export with TSL types.

Assertions, all at boundaries:
- `main.ts:34,87,1933,1937`: DOM element types supplied by Spark's HTML and the shared observer API.
- `main.ts:37`: shared `linFit` result is the three-number colour tuple.
- `main.ts:63`: shell choice value is one of the eight declared spark ids.
- `main.ts:112`: TSL supplies `interleavedGradientNoise`; the pinned declaration omits it.
- `main.ts:116`: WebGPU backend exposes `isWebGPUBackend`; the base backend declaration omits it.
- `main.ts:995`: WebGPU supplies the three-dimensional storage texture constructor and `wrapR`.
- `main.ts:1018,1020,1295`: TSL three-dimensional textures expose `sample`; the pinned declaration omits it.
- `main.ts:1031,1046,1055,1079,1130,1144,1161,1176,1187`: nine void TSL callbacks produce compute nodes. The pinned `Fn` declaration requires a return node.
- `main.ts:1218`: TSL `textureStore` accepts the storage texture node at runtime; its declaration asks for a texture.
- `main.ts:1229`: WebGPU renderer exposes `compileComputeAsync`; the pinned declaration omits it.
- `main.ts:1305`: two camera node values cross the structural TSL node boundary.
- `main.ts:1477`: WebGPU supplies `RenderPipeline`; the pinned declaration omits it.
- `main.ts:1480,1553,1557`: pass and bloom nodes expose `setResolutionScale`; their declarations omit it.
- `main.ts:1485`: TSL supplies `floatBitsToUint`; the pinned declaration omits it.
- `main.ts:1604`: the renderer's private animation object exposes the existing frame controls.
- `main.ts:1709,1721,1739`: the shared audio kit has loaded its noise buffer on these paths.

Guards, all on paths that cannot happen:
- `main.ts:770`: every act-two popcorn launch supplies `o.bits`.
- `main.ts:777`: Confetti, the only flutter type, supplies `m.bits`.
- `main.ts:783`: Popcorn, the only `m.pop` type, supplies `m.bits`.
- `main.ts:918`: Comet, the only salvo type, supplies `m.loft`.
- `main.ts:1464`: the loop's `wisps.length` condition guarantees the shifted item.
- `main.ts:1697`: `mixOut` runs only after `kit.live` succeeds, which provides `kit.out`.
- `main.ts:1703`: the preceding branch always leaves a gain node.
- `main.ts:1767,1770,1774`: every tick, pop and hiss cue supplies a level.
- `main.ts:1819`: `move`, the only `spinFrom` caller, checks `ptr` before calling.

Compare: `inlinecmp.mjs` reports `DIFFERENT 1838 lines`. `diff old.js new.js` contains only the guards above. Types and assertions strip cleanly; initial values and logic stay unchanged.

Verification: `npm run build` passed, including `spark/dist/main.js` at 70.6 kb. `npm run check` reports `ok spark/tsconfig.json`. Full result: `1 of 51 failed: tablecloth/tsconfig.json`. All reported errors are outside Spark, in the concurrent `tablecloth/src/` port. They were not changed.

Open: Claude logic and frame checks; Gemini review; Claude commit.



## Review: spark

No must-fix findings. Clean strict port without @ts-nocheck (unlike cauldron and beer), 0 tsc errors, zero any or non-null assertions.

Nits:
- spark/src/main.ts:1703 (nit): `if (!quiet) throw new Error(...)` is redundant even for tsc. The preceding `if (!quiet || quiet.context !== ac)` assigns `quiet = ac.createGain()`, so TypeScript already narrows `quiet` to `GainNode` at the return. Remove it to drop an unnecessary throw and inlinecmp hunk.
- spark/src/main.ts:1933,1937 (nit): `stage as Element` is redundant because `stage` is already `HTMLElement` (line 34), which extends `Element`.
- spark/src/main.ts:1267,1305 (nit): the two `as unknown as TSLNode` casts on `cameraPosition` and `positionWorld.sub(cameraPosition)` are not boundary casts; `ShaderNodeObject<T>` is invariant in `T`. Typing `toBox` as `(v: { x: TSLNode; y: TSLNode; z: TSLNode })` removes both casts with zero JS diff.
- spark/src/main.ts:28,1689,1767,1770,1774 (nit): every `cue()` call passes a numeric `level`. Making `level: number` required on `cue` and typing `SoundEvent` as a discriminated union (`tick | pop | hiss` with `level: number`, `pawl | thump` with `level?: number`) removes all three `e.level === undefined` guards and their inlinecmp hunks.
- spark/src/main.ts:777 (nit): `if (m.bits === undefined) return;` checks only `m.bits` before `(o.bits ?? m.bits) / 4`. Safe today because `act === 1` runs synchronously from line 759 while `pick === 'confetti'`, but guarding `const bits = o.bits ?? m.bits; if (bits === undefined) return;` matches HEAD's fallback intent.
- spark/src/main.ts:1485 (nit): `floatBitsToUint: typeof TSL.uint` uses `ConvertType` (`(...params: unknown[]) => ShaderNodeObject<Node>`), which is wider than the actual unary signature `(x: NodeRepresentation) => TSLNode`.
- spark/src/main.ts:1031,1046,1055,1079,1130,1144,1161,1176,1187 (nit): `(Fn as unknown as ComputeFn)` is a valid 0.170 vs 0.186.1 boundary cast, repeated 9 times; a single typed local `const computeFn = Fn as unknown as ComputeFn` would collapse them (at the cost of one inlinecmp line, so keeping inline is fine for the port step).

Verified checks:
- Guards (all 11): every guarded path is unreachable at runtime (lines 770, 777, 783, 918, 1464, 1697, 1703, 1767, 1770, 1774, 1819). Line 1697 (`!kit.out`) is unreachable because `shared/stim.ts:320-335` creates `out` synchronously with `ac` before `kit.live()` can return `ac`. Line 1703 is dead even for tsc (above).
- Casts: all 34 `as` casts are reported accurately in `## Report`; none hide a real mismatch or narrow HEAD's behaviour. Remaining WebGPU/TSL casts (lines 112, 116, 995, 1018, 1020, 1218, 1229, 1295, 1477, 1480, 1553, 1557, 1604) are genuine three@0.186.1 vs @types/three@0.170.0 or private `_animation` boundaries; lines 1709, 1721, 1739 (`kit.noise as AudioBuffer`) are guarded by `if (ac && kit.noise)` at all 4 call sites (lines 951, 1788, 1806, 1835).
- spark/src/curl-noise.d.ts: `snoiseVec3: (p: NodeRepresentation) => ShaderNodeObject<Node>` matches three@0.186.1 `examples/jsm/tsl/math/curlNoise.js` and `shared/fire.js:37,274-282` (omits `snoise`, which Spark does not import). Placement in `spark/src/` is right for this port: `cauldron` and `beer` do not import `curlNoise.js` (and put `@ts-nocheck` on TSL files), `shared/types/cdn.d.ts` is for raw CDN URLs and editing `shared/` needs its own bean and Tom's yes (hard rule 3), and `spark/tsconfig.json` includes `src/**/*.ts` (same toy-local pattern as `src/glsl.d.ts`).
- spark/index.html: diff swaps only the inline `<script type="module">` for `<script type="module" src="./dist/main.js"></script>`; importmap and all 8 modulepreloads are untouched.
- spark/tsconfig.json: byte-for-byte copy of `fakecash/tsconfig.json`; `tsc -p spark/tsconfig.json --noEmit` exits with 0 errors.

## Summary of Changes

- spark/src/main.ts holds the inline module script, typed under strict, with spark/src/curl-noise.d.ts for the curl noise addon; index.html loads ./dist/main.js.
- Logic check: type-stripped src matches HEAD except 11 guards on paths that cannot happen.
- Frame check: stim:first-frame, 0 console errors, 0 404s, as HEAD (pane hidden, no still).
- Gemini review: no must-fix; nits (redundant quiet throw, cue level type, Fn cast local) go to a later step.
