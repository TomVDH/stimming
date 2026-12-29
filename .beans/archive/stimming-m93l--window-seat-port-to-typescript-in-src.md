---
# stimming-m93l
title: 'Window seat: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:window
created_at: 2026-12-07T05:37:41Z
updated_at: 2026-12-14T20:12:46Z
parent: stimming-3s8z
---


Tom (2026-12-06): port main shelf and Slate toys; "Move to shared/" cleared the way (stimming-c00h moved the sky bake and cloud noise).

- [x] Inline module in window/index.html to window/src/main.ts; index.html loads ./dist/main.js
- [x] bolts3, ode, shader, van, wing3 to window/src/*.ts; old .js deleted
- [x] Page-relative URLs stay word for word (offThread paths, cabin.mp3, loadVan base)
- [x] tsconfig.json and src/README.md
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in window
- [x] Docs and comments that name the old paths
- [x] Frame check, commit and push



## Report

Ported Window seat (`window/`) to TypeScript under `window/src/`.

### Summary
- Extracted the inline `<script type="module">` from `window/index.html` (lines 101-2291) to `window/src/main.ts`, replaced it with `<script type="module" src="./dist/main.js"></script>`, and dropped the three moved modulepreload tags (`./shader.js`, `./wing3.js`, `./bolts3.js`).
- Moved `bolts3.js`, `ode.js`, `shader.js`, `van.js` and `wing3.js` to `window/src/*.ts` and deleted the five old `.js` files.
- Updated shared module imports to `../../shared/...` while keeping every page-relative runtime URL word for word (verified in source and `window/dist/main.js`): `offThread('../shared/cloudnoise.js', ...)` (`main.ts:335`), `offThread('../shared/skybake.js', ...)` (`main.ts:335,849`), `fetch('cabin.mp3')` (`main.ts:2192`), and `loadVan(base = './')` with `van-coast.png` and `van-land.png` (`van.ts:55-56`).
- Added `window/tsconfig.json` (copy of `tornado/tsconfig.json`) and `window/src/README.md`.

### Verification
- `inlinecmp.mjs`: `SAME 2237 lines`, `diff -u` empty.
- `toycmp.mjs`: `same 5 of 6 differ: main(new)`, `diff -ru` empty.
- `npm run build`: `window/dist/main.js` 292.3kb.
- `npm run check`: `ok window/tsconfig.json` (55 projects, 0 errors).

### Guards, `let x!: T`, `!`, and `as` inventory
- Guards added: 0 (confirmed by empty `inlinecmp` and `toycmp` diffs).
- `any` / `@ts-` directives: 0.
- `shader.ts`: 0 casts, 0 `!`, 0 `!:`.

Definite-assignment markers (`let x!: T`, 1 total):
- `main.ts:226` (`let renderer!: THREE.WebGLRenderer`): setup value assigned in `try { renderer = new THREE.WebGLRenderer(...); } catch { fail(); }` where `fail()` always throws (`: never`).

`as` casts by file:
- `bolts3.ts:114,115(x2),116,122,123` (`l as Line2`): `b.group.children` is typed `THREE.Object3D[]` in Three.js; `build()` only adds `Line2` instances.
- `van.ts:65` (`coast.data.buffer as ArrayBuffer`): `ImageData.data` allocates an `ArrayBuffer` (never `SharedArrayBuffer`), narrowing `ArrayBufferLike` for `THREE.DataTexture`.
- `wing3.ts:66` (`[[0, ...], [sections.length - 1, axis]] as [number, THREE.Vector3][]`): heterogeneous tuple array for cap loop.
- `wing3.ts:89` (`null as THREE.Texture | null`): keeps HEAD's `{ value: null }` initial value on `FOG_U.uFogN`.
- `wing3.ts:271` (`paint.clone() as THREE.MeshPhysicalMaterial`): Three.js types `clone()` as a base material rather than `MeshPhysicalMaterial`.
- `wing3.ts:529` (`k as keyof typeof DRY`, x4): narrows `for (const k in DRY)` key without changing HEAD's loop.
- `wing3.ts:543` (`[[1.1, 0.6, 0.09], [3.2, 0.7, 0.006]] as const`): tuple narrowing for modal flex loop.
- `wing3.ts:606,612,614` (`scene.fog as THREE.FogExp2`): `scene.fog` is created as `THREE.FogExp2` at L465 and never replaced.
- `wing3.ts:612` (`[0.9, 0.96, 1.06].map(...) as Vec3`): narrows `.map()` result to 3-tuple for `Color.setRGB(...args)`.
- `main.ts:151` (`null as unknown as SkyState`): keeps HEAD's `let sky = null` initial value; populated by `buildSky(firstSky)` before any read.
- `main.ts:284` (`{} as UniformSlots`): `Proxy` target in `slots()`.
- `main.ts:328` (`['L', 'T'] as const`): narrows sky texture keys.
- `main.ts:335` (`(await Promise.all([...])) as [Uint8Array<ArrayBuffer>, BakedSky, Awaited<ReturnType<typeof loadVan>> | null]`): `buildSteps` (`built`) returns `unknown`, erasing promise tuple types.
- `main.ts:450,478,1732` (`glowRT`, `envSmall`, `hist` pair `as [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget]`): targets are allocated right before by `sizeGlow()`, `envLight()`, and `sizeHist()`.
- `main.ts:561,563,582,594,610(x2),674,1784` (`as Vec3` / `as Vec2`): narrows `.map()` / `.slice()` results on fixed 3D/2D vector helpers (`sub`, `norm`, `toWorld`, `EYE.slice()`, `Ra`/`Ua`, `towerGeom().ax`, `toAir`).
- `main.ts:624,628,1134` (`qs.get('x' | 'vy' | 'at') as string`): preserves HEAD's `+qs.get(...) || 0` (unary `+null` is `0` at runtime).
- `main.ts:747` (`c.burst as number`): preserves HEAD's `c.burst > 0` (`undefined > 0` is `false` in JS).
- `main.ts:866` (`qs.get('peer')!.split(',').map(...) as Vec3`): tuple spread into `moveHead(dx, dy, dz)`.
- `main.ts:1206` (`{ rocket: 120, ... } as Record<string, number>`): string-keyed lookup with `forced`.
- `main.ts:1539` (`{ ...a, ... } as VanAirport`): runtime fields `x, z, c, s, dist` are populated in `nearAirports()` before read.
- `main.ts:2031` (`{ ArrowLeft: ... } as Record<string, Vec3>`): string-keyed lookup with `e.key`.
- `main.ts:2107` (`renderer.properties.get(M1) as { currentProgram?: { program?: WebGLProgram } }`): Three.js internal `renderer.properties` boundary.

Non-null assertions (`!`) by file:
- `ode.ts:57,65` (`a.getContext('2d')!`, `b.getContext('2d')!`): OffscreenCanvas 2D context boundary.
- `van.ts:47` (`cv.getContext('2d', { willReadFrequently: true })!`): OffscreenCanvas 2D context boundary.
- `wing3.ts:358` (`hinged.find(h => h.role === 'aileron')!`): `'aileron'` is pushed unconditionally at L319.
- `main.ts:103(x2),119,799,866` (`qs.get(...)!`): each directly guarded by `qs.has(...)`.
- `main.ts:152,171,849` (`h.E!`): set unconditionally on all `HOURS` entries at L147.
- `main.ts:220,225,236,2040` (`getElementById('stage')!`, `querySelector('.fail')!`, `querySelector('.cue')!`): static DOM elements in `window/index.html`.
- `main.ts:464,472(x2),1733` (`finalRT!`, `glowRT[0]!`, `outRT!`): allocated immediately before by `sizeGlow()` / `sizeOut()`.
- `main.ts:647` (`best!`): loop runs 8 times with `near >= 0 > room (-1)`.
- `main.ts:748` (`c.burst!`): directly inside `if ((c.burst as number) > 0)`.
- `main.ts:903,2203,2224` (`kit.out!`): `kit.live()` just returned a non-null `ac`, which initializes `kit.out`.
- `main.ts:1266(x2),1416(x2),1472(x2),1899(x4)` (`b.flash!`, `b.crater!`, `bm.flash!`, `bm!`, `EV.boom!`): only reached when `EV.boom` is non-null and `s >= BOOM_HIT` (after `stepEvents` sets `flash` and `crater`).
- `main.ts:1521` (`apCache.get(key)!`): directly guarded by `if (apCache.has(key))`.
- `main.ts:1552(x2),1563(x2)` (`p.dist!`, `q.dist!`): `a.dist` is set on every item pushed to `apList` right before `.sort()`.
- `main.ts:1648(x2)` (`vanTex!`): guarded by `if (VANC)`, which always loads `vanMap` into `vanTex`.

## Summary of Changes

- Gemini ported the inline module and five modules to `window/src/`; Claude checked and committed.
- Check (Claude): inlinecmp 2237 lines same; toycmp 5 of 5 modules same; `npx tsc -p window/tsconfig.json` 0 errors. The bundle keeps the page-relative URLs (both `offThread` paths, `cabin.mp3`, the van maps). The page loads `dist/main.js`, both bakes and both maps (200) and reaches first frame with no script errors.
- Pointers to the old paths now name `window/src/`: Calaeno, Gas giant, Railgun storm cells, the glass lab, the Vancouver bake script, five plan docs, the toy doc, the ports row 33.
- Left as is: `docs/plans/railgun-clouds-review.md` (a dated review), `shared/devrows.js:365` (a comment in `shared/`: needs Tom's yes), the audit output in `docs/inventory-stack.json` and `fxlab/data.json`.
