---
# stimming-atip
title: 'Frietkot: port to TypeScript'
status: completed
type: task
priority: normal
tags:
    - toy:frietkot
created_at: 2026-12-07T00:54:28Z
updated_at: 2026-12-14T20:12:17Z
parent: stimming-3s8z
---


Tom, 2026-12-06: the next port for the crew (Kimi 1). Track B item 6 of docs/plans/ts-shared-fx.md, the port step only. Window waits: other toys import its files. Jet hover waits: its chat is active. Standard: docs/standards/typescript.md.

- [x] Inline script moved to src/main.ts; index.html loads ./dist/main.js
- [x] frietkot/tsconfig.json
- [x] npm run build and npm run check: 0 errors for the toy
- [x] The ports.md row
- [x] Logic check (Claude): type-stripped src matches HEAD's inline script
- [x] Frame check in the in-app pane (Claude)
- [x] Review (Claude in Gemini's place), then commit (Claude)

Hand-over, 2026-12-06: Kimi 1 hit its usage limit with 340 type errors left. Gemini finishes the port after Fireworks (Tom: "Gemini finishes both"); Claude reviews in Gemini's place.



## Report

### Strict errors fixed
- Took `npx tsc -p frietkot/tsconfig.json --noEmit` from 340 errors to 0 (`strict: true`, zero `any`, zero `instanceof`).
- Left `frietkot/figures.js` untouched; `main.ts` imports `FIG_GLSL` from `../figures.js` with no type issues.
- Added interfaces `Well`, `Materials`, `WeatherSpec`, `Engine`, `Act`, `SoundBed`, `SoundGraph`, `TiltPass`, added `parked?: Person` to `Person`, and typed all functions, arrays (`RACK`, `FRY_SIGN`, `electrodeMats`, `lateWins`, `VILLAGE`, `FAR_LAMPS`, `sitters`, `QUEUE`, `LINE`, `line`, `people`, `touches`, `sndVoices`), maps/records (`SAUCES`, `NEON`, `WEATHER`, `PARK`, `SPEED`, `TALL`, `SCALE`, `NOSE`, `LOOKS`), and mutable state (`press`, `pinch`, `SND`, `orderRun`).
- Updated row 39 of `docs/plans/ports.md`.

### Definite-assignment markers (`!:`)
- `frietkot/src/main.ts:150`: `let markReady!: () => void;` (assigned synchronously inside `new Promise<void>` on the next line during setup).
- `frietkot/src/main.ts:155`: `let renderer!: THREE.WebGLRenderer;` (assigned once in setup `try`; `catch` rethrows).

### Non-null assertions (`!`)
- `frietkot/src/main.ts:72`: `document.getElementById('stage')!` (guaranteed by `#stage` in `frietkot/index.html`).
- `frietkot/src/main.ts:159`: `stage.querySelector<HTMLElement>('.fail')!` (guaranteed by `.fail` inside `#stage` in `frietkot/index.html`).

### Type assertions (`as`)
- `frietkot/src/main.ts:95`: `wxSaved as string` (`localStorage.getItem` boundary; `WX_PICKS.some(o => o.value === wxSaved)` already proves `wxSaved` is a string).
- `frietkot/src/main.ts:246, 532, 608, 1143, 1296, 1316, 1340, 1341, 1468, 3042, 3783`: `linFit(...) as Vec3` / `linFit(...).map(...) as Vec3` (13 sites; `shared/stim.js` `linFit` returns `number[]`, always 3 elements).
- `frietkot/src/main.ts:469, 593`: `{ derivatives: true } as unknown as THREE.ShaderMaterial['extensions']` and `{ derivatives: true } as THREE.ShaderMaterialParameters['extensions']` (`@types/three` 0.170 dropped WebGL 1 `derivatives` from `extensions`; preserves HEAD JS).
- `frietkot/src/main.ts:609`: `} as Materials;` (`M.village` and `M.menu` are attached immediately below during setup).
- `frietkot/src/main.ts:1198, 1650`: `LAMP.toArray().map(...) as Vec3` and `new THREE.Vector3(...).toArray() as Vec3` (`@types/three` `Vector3.toArray()` returns `number[]`, always 3 elements).
- `frietkot/src/main.ts:1882`: `({ neon: 0, board: 1, box: 2 } as Record<string, number>)[signKey]` (indexed object literal; `signKey` is already validated against the 3 keys on the line above).
- `frietkot/src/main.ts:1887`: `(signKey === 'board' ? [0.5, 0.4, 0.28] : [1.0, 0.9, 0.75]) as Vec3` (ternary array literal widens to `number[]` without contextual tuple type).
- `frietkot/src/main.ts:2872`: `f.kind === 13 ? f.thing as number : f.hold` (all `kind === 13` figures are spawned with `thing: 0 | 1 | 2`).
- `frietkot/src/main.ts:2891`: `[[0, U.uVeh0], [1, U.uVeh1]] as const` (const tuple inference for `[index, uniform]`, not a type cast).
- `frietkot/src/main.ts:3080`: `(bloom.highPassUniforms as Record<string, THREE.IUniform>).smoothWidth` (`@types/three` types `UnrealBloomPass.highPassUniforms` as `object`).
- `frietkot/src/main.ts:3312`: `+(QS.get('sleep') as string) || 60000` (`URLSearchParams.get` boundary; preserves HEAD's `+null || 60000`).
- `frietkot/src/main.ts:3814, 3815, 3817, 3818, 3819`: `ui.setting(...)?.value as number | string | boolean | undefined` (5 sites; `shared/stim.js` `ui.setting` returns union `SettingValue`).

### Guards and narrowing checks (20 checks across 16 `inlinecmp` hunks)
- `frietkot/src/main.ts:1352-1353` (`paintWins`): `if (winMesh.instanceColor)` / `if (haloMesh.instanceColor)` (unreachable null: `lateWins` always has >= 1 entry, so `setColorAt` always allocates `instanceColor`).
- `frietkot/src/main.ts:1898` (`drawSign`): `if (!g) return;` (unreachable null: `signCanvas` is a fresh canvas created for 2D).
- `frietkot/src/main.ts:2436` (`stepLine`): `if (!f) return;` (unreachable undefined: `if (!line.length ...)` checked 3 lines above).
- `frietkot/src/main.ts:2512` (`collect`): `if (!b) return;` (unreachable null: only called from `spawn` with slots from `RACK.filter(q => q.bike?.left)`).
- `frietkot/src/main.ts:2667` (`stepPeople`, `kind === 5`): `if (!o || o.gone)` (unreachable `!o`: dogs are only created in `spawnDog` with `owner: f`).
- `frietkot/src/main.ts:2677` (`stepPeople`): `if (f.delay && f.delay > 0)` (narrowing check for `delay?: number`; logically identical to HEAD's `undefined > 0 === false` for all `number | undefined`).
- `frietkot/src/main.ts:2678` (`stepPeople`): `if (f.fleeHold && f.fleeHold > 0 ...)` (narrowing check for `fleeHold?: number`; logically identical to HEAD's `undefined > 0 === false`).
- `frietkot/src/main.ts:2701` (`stepPeople`, `kind === 4`): `if (!k) continue;` (unreachable null: `lightUp(f)` unconditionally assigns `f.smk`).
- `frietkot/src/main.ts:2714` (`stepPeople`, `dealWait`): `&& f.shiftT != null` (unreachable null: dealer spawns with `shiftT: 0.4`).
- `frietkot/src/main.ts:2717` (`stepPeople`, `dealSwap`): `&& f.swapT != null` (unreachable null: `dealCome` sets `f.swapT = d.swapT = 2.2`).
- `frietkot/src/main.ts:2730` (`stepPeople`, `kick`): `&& f.parked` (unreachable undefined: `kick` only reached from `toRide` after `park` sets `f.parked`).
- `frietkot/src/main.ts:2737` (`stepPeople`, gang `loiter`): `&& f.parked` (unreachable undefined: gang members enter `loiter` from `hang` after `park` sets `f.parked`).
- `frietkot/src/main.ts:2761` (`arrive`, `park`): `if (!pk || !f.spot) return;` (unreachable undefined: non-gang `park` only entered from `spawn` line 2472 which sets both `pk` and `spot`).
- `frietkot/src/main.ts:2781` (`arrive`, `dealCome`): `if (!d) return;` (unreachable undefined: buyer spawns with `partner: d`).
- `frietkot/src/main.ts:2788` (`arrive`, `hang`): `&& f.hangT != null` (unreachable null: all 4 `hang` spawners set `hangT`).
- `frietkot/src/main.ts:2790` (`arrive`, `toRide` dud): `&& f.parked` (unreachable undefined: dud gang members set `f.parked` in `park`).
- `frietkot/src/main.ts:2795` (`arrive`, `toRide`): `&& f.parked && f.ride` (unreachable falsy: all `toRide` transitions set both `f.parked` and `f.ride`).
- `frietkot/src/main.ts:2808` (`served`): `if (f.spot) f.spot.who = null;` (unreachable undefined: `served` only runs for `wait` state, which always has `spot`).
- `frietkot/src/main.ts:2810-2811` (`served`): `&& f.parked` (unreachable undefined: riders in `wait` state always set `f.parked` in `park`).
- `frietkot/src/main.ts:3502` (`graph`): `if (!ac || !kit.out) return null;` (unreachable `!kit.out`: `kit.live()` non-null guarantees `kit.out` was created in `shared/stim.ts:321-335`).

### inlinecmp diff
- `inlinecmp.mjs "$PWD" frietkot /private/tmp/claude-501/s/013906495305/scratchpad/frietkotcmp`: `DIFFERENT 4135 lines`.
- `diff -u old.js new.js` shows only the `../figures.js` import path change plus the 16 hunks containing the 20 guards/narrowing checks listed above; zero other logic or syntax changes across all 4,135 lines.

### Build and check output
- `npm run build`: succeeded (`frietkot/dist/main.js 163.2kb`).
- `npm run check`: `ok   frietkot/tsconfig.json`; `44 projects, 0 errors`.

## Summary of Changes

- frietkot/src/main.ts holds the inline module script, typed under strict; index.html loads ./dist/main.js. figures.js stays as JavaScript for Train Ride and shiplaunch. Kimi 1 started it; Gemini finished it.
- Logic check: type-stripped src matches HEAD except the figures.js path and 20 guards. Each sits on a path that cannot happen, or one where HEAD threw a TypeError. No guard changes the order of rnd() calls.
- Frame check: 0 script errors over 30 s; the queue, a dog and the bikes run.
- Nits for the split step: the non-boundary casts as Materials, as Vec3 on linFit.
