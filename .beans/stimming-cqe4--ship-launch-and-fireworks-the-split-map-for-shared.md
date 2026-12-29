---
# stimming-cqe4
title: 'Ship launch and Fireworks: the split map for shared FX'
status: in-progress
type: spike
priority: normal
tags:
    - toy:shiplaunch
    - toy:fireworks
created_at: 2026-12-07T00:40:48Z
updated_at: 2026-12-14T20:07:11Z
parent: stimming-3s8z
---


Tom, 2026-12-06: the split map for Track B item 1 (docs/plans/ts-shared-fx.md), read only, for Gemini. The Kimis port Ship launch and Fireworks at the same time; this map plans the split step that follows.

- [x] Map each FX family in launch and fireworks: functions, shaders, state they read
- [x] Match each to a shared module that exists or is planned
- [x] Write docs/plans/launch-split.md: the src/ layout per toy and the lift order
- [ ] Review the Kimi port diffs when Claude asks


## Report

- Wrote `docs/plans/launch-split.md` (status: draft, waits for Tom; bean: stimming-cqe4) from `HEAD:launch/index.html` and `HEAD:fireworks/index.html`.
- Confirmed the 8 FX families in `docs/plans/ts-shared-fx.md` and added 4 findings: `K2_NOISE` (word for word), `K2: orbs` (both toys), `launch` 96-cubed volume noise bake (word for word `shared/volnoise.ts`), and single-toy boundaries (smoke train, 2D fluid, DoF, letterbox in `launch`; smoke puffs, flares, clouds, snow in `fireworks`).
- Classified every shared family: word for word (`K2_NOISE`, `makeBloom`, `renderMirror` setup), near copy (`K2_HAZE`, `makeOrbs`, `K6` sparks, `makeGrade`), and different (`K2_SKY` beyond `k2stars`, water surface shaders, smoke).
- Mapped target `src/` folder layouts by part for both toys (matching `observatory/src` and `railgun/src`) with free FX modules taking inputs as arguments.
- Ordered the lift queue: immediate existing-module adoptions (`volnoise.ts`, `grade.js`, `flare.js`, `sky.js`), then lift 1 (`shared/three-post.ts` bicubic bloom options) with deterministic same-frame proofs for both toys.


## Review: launch

Reviewed Kimi 1's Ship launch port (`stimming-83m4`) against `HEAD:launch/index.html`, `launch/index.html`, `launch/tsconfig.json`, `docs/plans/ports.md`, and `docs/plans/launch-split.md`.
Independent esbuild type-strip diff confirms only the five `../../shared/` import paths and the three guards differ from HEAD. Zero `any`. No must-fix findings.

### Verified clean
- Three guards: all three paths are unreachable at runtime. `endFlight` (`launch/src/main.ts:1779`) is called only from `flyTo(f)` when `flight` is active; `soundBed` (`launch/src/main.ts:2084`) calls `marsh(ac)` immediately above, which always initializes `bed`; `dofPass.render` (`launch/src/main.ts:2327`) runs only after top-level `makeSceneRT(2, 2)` initializes `sceneRT` and nothing resets it to `null`.
- `launch/index.html`: diff swaps only the inline script for `./dist/main.js`; importmap is untouched; all 17 `modulepreload` links still resolve to the exact URLs imported by `launch/dist/main.js` (including `../shared/*` matching `../../shared/*` from `dist/`).
- `launch/tsconfig.json`: exact copy of `fakecash/tsconfig.json`. `docs/plans/ports.md` row 38 matches the repo convention. No `docs/toys/launch.md` exists.

### Findings (nits and split notes)
- nit: `launch/src/main.ts:96,104`, non-DOM definite-assignment `!` on `markReady` and `renderer` breaks `docs/standards/typescript.md` (`!` is for guaranteed DOM lookups only); safe at runtime, clean up at split with `let markReady: () => void = () => {}` and an init helper for `renderer` (the three DOM `!` assertions on `#stage`, `.fail`, `.cue` are guaranteed by `launch/index.html`).
- nit: `launch/src/main.ts:1141`, `LIGHT as unknown as null` and `[MIRROR] as never[]` hide a real type mismatch caused by missing JSDoc on `makeRocket` in `shared/rocket.js` (out of scope for a toy port); add JSDoc to `shared/rocket.js` in its own `shared/` bean before or during split so `launch/src/rocket/flight.ts` drops both casts.
- nit: `launch/src/main.ts:1704,1708`, `null as unknown as unknown[]` hides a GSAP `timeline.call` parameter mismatch (`params` expects `unknown[] | undefined`, not `null`); GSAP accepts `null` at runtime, pass `undefined` during split.
- nit: `launch/src/main.ts:1690,1918`, non-boundary casts `as Flight` (omits `tl`, set 6 lines later) and `as Bird[]` (omits `wait`, `turn`, `goalX`, `near`, `side`, set in `seedBirds` before `flyBirds`) hide partially initialized objects; initialize defaults or type fields optional when splitting `rocket/flight.ts` and `world/birds.ts`.
- nit: `launch/src/main.ts:1439,874,1862`, double casts `null as unknown as THREE.Material` (`fluidQuad`) and `PlaneGeometry as unknown as InstancedBufferGeometry` (`mistGeo`, `birdGeo`); safe at runtime, clean up during split (initialize `fluidQuad` with `clearMat`).
- nit: `launch/src/main.ts:2052,2067,2107,2147,2154,2168,2184`, seven non-boundary `kit.out as AudioNode` casts; safe because `shared/stim.ts` creates `out` whenever `kit.live()` returns an `AudioContext`, narrow with `if (!ac || !kit.out) return;` when splitting `sound/sound.ts`.
- nit: `launch/src/main.ts:61-62,2493`, `store.get(...) as string` and `URLSearchParams.get('sleep') as string` cast `string | null` to `string`; safe because surrounding null/fallback checks hold, narrow cleanly during split.
- nit (split tripwire): top-level closure cycles (`ui` bar callbacks -> `setDawn`/`setBox`/`setLens`/`draw`/`wake`, `makeDof` -> `sceneRT`, `makeBloom` -> `rung`, `endFlight` fan-out, and shared mutable uniform bag `U` referenced by `ROCKETS` and `flame`) must be decoupled through `state.ts` and factory arguments in the split step; keep `fetch('thrust.mp3')` document-relative (do not switch to `import.meta.url` without `../`).
