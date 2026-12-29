---
# stimming-60ld
title: 'Glass: port to TypeScript in src/'
status: completed
type: task
priority: normal
tags:
    - toy:glass
created_at: 2026-12-07T07:15:43Z
updated_at: 2026-12-14T20:07:49Z
parent: stimming-3s8z
---


Tom (2026-12-07): "Yes, start them" (Glass, then Soap).

- [x] The main inline module in glass/index.html to glass/src/main.ts; the intro script stays inline
- [x] index.html loads ./dist/main.js; tsconfig.json; gunshot.wav stays page-relative
- [x] Logic equal to HEAD after type stripping; npm run build; npm run check 0 errors in glass
- [x] ports.md row 13, frame check, commit and push

## Report

- Files: extracted the main inline module from `glass/index.html` to `glass/src/main.ts`, replaced it with `<script type="module" src="./dist/main.js"></script>`, kept the second inline intro script (`playIntro` with `pageReady`), importmap, and modulepreloads word for word, and added `glass/tsconfig.json` (copy of `window/tsconfig.json`). Updated shared imports in `glass/src/main.ts` (`../../shared/stim.js` and dynamic `import('../../shared/flashguard-three.js')`), kept bare `three` / `three/addons/...` dynamic imports and page-relative `gunshot.wav` untouched.
- Logic compare (`inlinecmp.mjs` against HEAD): `SAME 3034 lines`, empty `diff -u`.
- Build & check: `npm run build` produced `glass/dist/main.js` (118.0kb, passes `node --check`); `npm run check` passed 62 projects with 0 errors (`ok glass/tsconfig.json`).
- Guards: 0. `let x!: T`: 0. `any`: 0. `@ts-` comments: 0.
- `as` casts in `glass/src/main.ts`:
  - Setup values initialized to `null` in HEAD and assigned in `start()` before rendering (`null as unknown as T`, 41 bindings across L1584-1586, L1589-1591, L1593, L1595-1596, L2343): `THREE`, `renderer`, `scene`, `camera`, `backRT`, `crackRT`, `crackScene`, `crackCam`, `crackMesh`, `crackMat`, `wall`, `floor`, `wallMat`, `floorMat`, `frameG`, `beadMat`, `pane`, `paneMat`, `bokeh`, `bokehMat`, `bgQuad`, `bgMat`, `shardMesh`, `shardMat`, `xfTex`, `mark`, `ray`, `ndc`, `hitV`, `tmpV`, `paneP`, `floorP`, `dbs`, `composer`, `bloom`, `flashU.value`, `flashS.value`, `flashMesh`, `flashCore`, `flashLight`, `brickMesh`. Keeps HEAD initial values unchanged.
  - String-to-union boundary checks (L52, L2204-2205, L2223, L2229, L2231): `v as GlassKind` and `v as ToolKind` against `KINDS.includes(...)` and `TOOLS[...]` for `localStorage` and bar callbacks.
  - Tuple `.map()` boundary (L1600, L1632, L2381, L2391, L2401, L2407): `.map(...) as Vec3` because `Array.prototype.map` returns `number[]`.
  - Three.js boundaries: L1709 (`frameG.children.pop() as THREE_NS.Mesh`), L1858 (`xfTex.image.data as unknown as Float32Array`, because `@types/three` types `DataTextureImageData.data` as `Uint8Array | Uint8ClampedArray` while `xfTex` is `FloatType` with a `Float32Array`), L2298 (`((m as THREE_NS.Mesh).material as THREE_NS.ShaderMaterial)` on `flashMesh.children`).
  - DOM boundaries: L2598, L2602 (`e.target as Element` for `.closest?.(...)`), L2626 (`panel.querySelector('.fail') as HTMLElement`).
- `!` non-null assertions in `glass/src/main.ts`:
  - DOM: L53 (`document.getElementById('stage')!`).
  - Audio setup/lazy Tone: L124 (`out!` after `live()`), L164 (`first!` from non-empty `ratios`), L285, L300, L328, L330, L331 (`kit.out!`, `Tone!`, `shotBuf!`, `room!` after `kit.tone()` / `room` / `shotBuf?.loaded` checks).
  - Map/stack invariants: L481, L628, L800 (`cells.get(k)!`, `grid.get(...)!` after `.has(...)`), L691 (`u!` in `do...while` on non-empty `next`), L826 (`stack.pop()!` inside `while (stack.length)`).
  - Setup/caller-guarded state: L940, L961-962, L972-973 (`hf!` after `hfInit()`), L1035, L1042, L1116-1118, L1122, L1124, L2099 (`sim!` under `sim && sim.active` or `state === 'shattered'`), L1711 (`frameMat!` in `build()` after `start()`), L1944, L1947-1950, L1954 (`bulge!` in `stepBulge()`, called under `if (bulge)`), L1961, L1977, L1982, L2036, L2052, L2056 (`pending!`, `p.polys!`, `p.drop!` in staged `shatter()`/`burstTempered()`), L2116-2119, L2121, L2123, L2130, L2132, L2134, L2137-2138 (`rw!` in `stepRewind()`, called under `if (rw)`), L2241, L2244 (`holeMesh!` in `addHole()` after `start()`), L2293, L2295, L2297 (`flash!` in `stepFlash()`, called under `if (flash)`), L2357-2358, L2379, L2412, L2443 (`brick!`, `b.power!` while `brick` is active), L2550 (`using!` when `wind` is truthy).

## Summary of Changes

- Gemini moved the main inline module to `glass/src/main.ts`; the intro script stays inline. Claude checked and committed.
- Check (Claude): inlinecmp 3034 lines same; `npx tsc -p glass/tsconfig.json` 0 errors. The page loads `dist/main.js`, then `shared/flashguard-three.js` by its dynamic import (200), and reaches first frame; no script errors. A first load failed on a dev-server connection reset for that import; a reload was clean.
- ports.md row 13 has the note.
