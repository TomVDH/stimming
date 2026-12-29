---
# stimming-47br
title: 'Night vision: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:nvg
created_at: 2026-12-07T06:55:19Z
updated_at: 2026-12-14T20:09:50Z
parent: stimming-3s8z
---


Tom (2026-12-06): "Yes, start them" (Rupert, then Night vision).

- [x] Inline module to nvg/src/main.ts; apartment, atmos, field, harbour, raid to nvg/src/*.ts; old .js deleted
- [x] tube.js stays JavaScript in nvg/: Railgun's sight imports it
- [x] index.html loads ./dist/main.js; tsconfig.json and src/README.md
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in nvg
- [x] Plan doc, frame check, commit and push

## Report

Ported Night vision (`nvg/`) to TypeScript in `nvg/src/`:
- Moved the inline `<script type="module">` (L63-L467) from `nvg/index.html` to `nvg/src/main.ts`, updated `../shared/` imports to `../../shared/` and `./tube.js` to `../tube.js`, kept `import("./harbour.js")`, `import("./apartment.js")`, and `import("./raid.js")` word for word, and replaced the inline script with `<script type="module" src="./dist/main.js"></script>`.
- Moved `apartment.js`, `atmos.js`, `field.js`, `harbour.js`, and `raid.js` to `nvg/src/*.ts` and deleted the five old `.js` files. Left `nvg/tube.js` untouched.
- Added `nvg/tsconfig.json` (copy of `window/tsconfig.json`) and `nvg/src/README.md`.

### How `main.ts` types `Tube`
- Follows `railgun/src/view/sight.ts`: `allowJs` (from root `tsconfig.json`) infers the `Tube` class shape directly from `../tube.js`.
- The only boundary cast needed is on `sigU.tCam` (initialized to `null` in `tube.js`, so inferred as `{ value: null }`): `(tube.sigU.tCam as THREE.IUniform<THREE.Texture | null>).value = vtex` on L245, matching `railgun/src/view/sight.ts:136`.

### Checks
- `inlinecmp.mjs` (`nvg/src/main.ts` vs `HEAD:nvg/index.html`): `DIFFERENT 422 lines`, diff is solely the expected `import { Tube } from "./tube.js"` -> `import { Tube } from "../tube.js"` line.
- `toycmp.mjs` (`nvg/src/*.ts` vs `HEAD:nvg/*.js`): `same 5 of 6 differ: main(new)`, empty `diff -ru` across `apartment.js`, `atmos.js`, `field.js`, `harbour.js`, and `raid.js`.
- `npm run build`: built `nvg/dist/main.js` (105.6kb), `node --check` passes, bundles `apartment.ts`/`atmos.ts`/`field.ts`/`harbour.ts`/`raid.ts` inline, keeps `import { Tube } from "../tube.js"` and `../../shared/` imports.
- `npm run check`: `ok nvg/tsconfig.json` and `ok railgun/tsconfig.json` (61 projects, 0 errors).

### Guards, `any`, `!:`, `as`, and `!`
- Guards added: none (0).
- `any` / `@ts-` directives: none (0).

#### `nvg/src/main.ts`
- `let x!: T` (1):
  - L27 `let worldUp!: () => void`: setup value assigned synchronously on L28 inside `new Promise<void>`.
- `as` casts (5):
  - L32 `document.getElementById('c') as HTMLCanvasElement`: DOM boundary for `#c` canvas in `nvg/index.html`.
  - L38 `v as FormatId`, L47 `v as PlaceId`: `initPage` `onPick` callback passes `string`; options are limited to `FormatId` / `PlaceId`.
  - L194 `['pointerup', 'pointercancel', 'lostpointercapture'] as const`: narrows event names so `addEventListener` binds `PointerEvent`.
  - L245 `tube.sigU.tCam as THREE.IUniform<THREE.Texture | null>`: `tube.js` starts `tCam.value` at `null` (same boundary cast as `railgun/src/view/sight.ts:136`).
- `!` non-null assertions (18):
  - L31 `document.getElementById('view')!`: `#view` always exists in `nvg/index.html`.
  - L92 `worlds[name]!`: assigned on the immediately preceding line via `||=`.
  - L96-98, L100 `world!` (6 uses): `enter()` is only called after `world` is assigned.
  - L291, L305 `kit.out!`: only reached inside `sfx` after `kit.live()` returns a live `AudioContext`, which creates `kit.out`.
  - L317-319 `whine!`, L323 `wGain!`, `kit.ac!`: only reached after `ensure()` succeeds, which creates `whine`, `wGain`, and `kit.ac`.
  - L332 `ui.slider!`, L335, L421 `ui.choice!`: declared in the `initPage` bar spec.

#### `nvg/src/atmos.ts`
- `let x!: T`: none (0).
- `!`: none (0).
- `as` casts (1):
  - L77 `m as THREE.ShaderMaterial`: checks `.isShaderMaterial` on `THREE.Material` in `fogify()` with no new `instanceof` filter.

#### `nvg/src/apartment.ts`
- `let x!: T`: none (0).
- `as`: none (0).
- `!` non-null assertions (2):
  - L28 `c.getContext('2d')!`, L268 `clockC.getContext('2d')!`: 2D canvas contexts on fresh `<canvas>` elements.

#### `nvg/src/field.ts`
- `let x!: T`: none (0).
- `as` casts (2):
  - L14 road control points `as [number, number, number][]`, L172 loose tree list `as [number, number, number][]`: narrows tuple literals for spread into `Vector3` / `spots[2].push`.
- `!` non-null assertions (4):
  - L129, L146 `mergeGeometries(...)!`: non-empty compatible geometry arrays in `coniferGeometry` / `broadleafGeometry`.
  - L426, L438 `lights.car!`: populated by `buildCar(lights)` at L370 before `update()` ever runs.

#### `nvg/src/harbour.ts`
- `let x!: T`: none (0).
- `as` casts (1):
  - L420 buoy spec list `as [number, number, string][]`: narrows `[x, z, colour]` tuple literals.
- `!` non-null assertions (4):
  - L309 `mergeGeometries(...)!`: merges two cylinder geometries for the bollard mesh.
  - L547, L551 `y.phase!`, L553 `y.lamp!`: set on every yacht before pushing into `yachts`.

#### `nvg/src/raid.ts`
- None (0 `as`, 0 `!`, 0 `!:`, 0 guards, 0 `any`).

## Summary of Changes

- Gemini moved the inline module and apartment, atmos, field, harbour, raid to `nvg/src/`; Claude checked and committed. `nvg/tube.js` stays JavaScript in place: Railgun's sight imports it.
- Check (Claude): inlinecmp differs only in the tube import (`./tube.js` to `../tube.js`); toycmp 5 of 5 modules same; `npx tsc` 0 errors in nvg and in railgun. The page loads `dist/main.js` and `tube.js` (200) and draws (9724 draw calls in 1.5 s); no script errors.
- `docs/plans/nvg.md`: the file table names `src/`.
