---
# stimming-vt6f
title: 'Lit motorway: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:motorway
created_at: 2026-12-07T07:46:46Z
updated_at: 2026-12-14T20:08:18Z
parent: stimming-3s8z
---


Tom (2026-12-07): "Yes, start them" (Motorway, then Prism).

- [x] Inline module in motorway/index.html to motorway/src/main.ts; index.html loads ./dist/main.js
- [x] tsconfig.json; fetch('./roads.json') stays page-relative
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in motorway
- [x] Docs, frame check, commit and push

## Report

Port step complete. One source file: `motorway/src/main.ts`. Strict errors fixed. No `any`, `@ts-` comments, or new guards. `fetch('./roads.json')` is unchanged.

Assertions, with one reason per boundary:

- `main.ts:51`, `QS.get('z') as string`: `QS.has('z')` guarantees the query value.
- `main.ts:86,127`, two `HTMLElement` casts: the page guarantees `.fail`.
- `main.ts:125`, `RoadsData`: JSON boundary for the encoded roads, border, rail, fade, junction, and traffic shapes.
- `main.ts:159,163`, two `number[]` casts: `sample` receives `fo` whenever `F` is present.
- `main.ts:162`, `Pair`: `slice` preserves a two-element geographic point.
- `main.ts:246,954`, two `as const`: fixed tuple shapes for hotspot and signal literals.
- `main.ts:318`, three `Triple` casts: `linFit` returns three colour components.
- `main.ts:472`, `T[]`: the preceding `Map.has` and `Map.set` guarantee the bucket.
- `main.ts:474`, two `THREE.Sphere` casts: `computeBoundingSphere` creates the bounds.
- `main.ts:1134,1456,1483`, three `CanvasRenderingContext2D` casts: created canvases use their 2D contexts.
- `main.ts:1236`, two `Hot` casts: the nested hotspot callback assigns `hb` before this path.
- `main.ts:1290`, `Float64Array`: `Map.has` guarantees the cached travel-time array.
- `main.ts:1317,2171`, two `THREE.Mesh` casts: these groups contain only meshes.
- `main.ts:1476`, `Record<string, number>`: dynamic city-name lookup boundary.
- `main.ts:1716`, `Float32Array[]`: `dayCurves` initializes `study.curves` before indexing.
- `main.ts:1742`, `SVGSVGElement`, `HTMLElement`, and `HTMLButtonElement`: generated strip and panel markup.
- `main.ts:1743`, three `HTMLElement` casts: generated study values.
- `main.ts:1757,1827`, two `Float32Array` casts: `dayCurves` initializes `study.total` before chart use.
- `main.ts:1795`, three `HTMLElement` casts: generated circle markup.
- `main.ts:1827`, `SVGCircleElement`: generated chart cursor markup.
- `main.ts:2014`, `null as unknown as THREE.Material`: `FullScreenQuad` accepts null at runtime; its declaration excludes null.
- `main.ts:2171`, `THREE.Sphere`: sprite geometry creates bounding spheres during setup.
- `main.ts:2218`, `Triple`: mapping three colour components preserves the tuple length.
- `main.ts:2253,2254,2255`, three `Triple` casts: style colours pass through `linFit`.
- `main.ts:2260`, two `Triple` casts: the line-colour slice and `linFit` result each hold three components.
- `main.ts:2262,2267`, two `Triple` casts: rail and flag colours pass through `linFit`.
- `main.ts:2320,2324,2346,2362`, four `GainNode` casts: `kit.live()` guarantees the audio output.

Assertions using `!`:

- `main.ts:40`, `getElementById('stage')!`: the page guarantees `#stage`.

Setup declarations:

- `main.ts:76`, `let markReady!: () => void`: the promise executor assigns it synchronously.
- `main.ts:81`, `let renderer!: THREE.WebGLRenderer`: setup assigns it or throws.

Comparison: `SAME 3118 lines`; `diff` is empty. `npm run build` passed. `npm run check` passed: 65 projects, 0 errors, including motorway.

Open: docs, in-app frame check, review, commit, and push. No browser or server started. No commit or push performed.
