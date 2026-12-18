# Sonder on WebGPU and TSL

Status: in progress (Tom, 2026-12-18). Epic `stimming-46nv`.

Sonder runs on three.js 0.170.0 and `WebGLRenderer`. Its looks are GLSL strings; many are patched into built-in materials.
WebGPURenderer does not run those. A port rewrites them as TSL node modules.

## Rules

1. The WebGL toy (`sonder/index.html`) stays live and unchanged. The port lives at `sonder/next.html` until Tom moves the default.
2. three.js 0.186.1, the Compute importmap: copy it word for word from `galaxy/index.html`.
3. The backend comes from `shared/backend.ts`: Firefox and `?gl` take WebGL2, `?gpu` takes WebGPU.
4. One module per look, in `sonder/gpu/`. A module imports no three.js code: the page passes `THREE` and `TSL`, as `shared/film-tsl.ts` does.
5. TSL `Fn` only. No `glslFn`, no `wgslFn`: each runs on one backend.
6. A shared effect comes from its shared TSL twin (`film-tsl.ts`, `bokeh-tsl.ts`, `flare-tsl.ts`, `three-post.ts`). Never write a second copy.
7. Geometry code is shared as it is: `shared/megacity/vancouver.js`, `sonder/van-bay-shape.js`, `near/layout.js`, `near/sets.js`, `sonder/life.js`.
8. Each slice owns its files. No slice edits another slice's files.

## Slices

| Slice | Bean | Model | Files | Done when |
|---|---|---|---|---|
| A Foundation | `stimming-sj1o` | Opus | `sonder/next.html`, `sonder/gpu/main.js`, `sonder/gpu/README.md`, `tools/assemble-site.mjs` | Towers draw with plain glass on WebGPU and on `?gl`; frame time is written here |
| B Rooms | `stimming-4tsa` | Opus | `shared/megacity/near/rooms-tsl.js`, `sonder/gpu/lab-rooms.html` | One room matches its WebGL twin in the lab page |
| C Sky and ground | `stimming-1fq5` | Sonnet | `sonder/gpu/sky.js`, `precip.js`, `shore.js`, `lab-env.html` | Each shows in the lab page |
| D Far towers and figures | `stimming-wdwv` | Sonnet | `sonder/gpu/far.js`, `folk.js`, `lab-far.html` | Each shows in the lab page |
| E Picture chain, F Parity | `stimming-um9j` | Sonnet, then the lead chat | `sonder/gpu/post.js`, the Dev sheet | Parity pictures; Tom decides the default |

## Order

A, B, C and D start together. B, C and D prove their modules in their own lab pages, so they do not wait for A.
The lead chat joins the modules in `sonder/gpu/main.js` when A and one other slice are done.

## Module contract (A may refine it in `sonder/gpu/README.md`)

```js
// A module exports one maker. It takes the namespaces and returns nodes or a material, and its uniforms.
export function makeSky(THREE, TSL, opts) { return { material, uniforms, update(dt, look) {} }; }
```

## Source inventory (WebGL)

| Look | Where | Size |
|---|---|---|
| Rooms behind glass | `shared/megacity/near/rooms.js` (`ROOM_FS`, lite, glass, wet), `near/surfaces.js` | about 2,500 lines |
| Tower shell, balcony figures, string lights | `shared/megacity/vancouver.js`, `near/folk.js` | 7 shader sites |
| Far and middle towers, ground | `sonder/field.js` (`FAR_FS`) | 7 shader sites |
| Sky, rain and snow, mountains, inlet | `sonder/sky.js`, `precip.js`, `northshore.js` | small |
| Picture chain | `sonder/main.js`, shared `output.js`, film, bokeh | 3 sites |

## Open questions

- Rooms: three's GLSL transpiler (`three/addons/transpiler/`) or a hand port. Slice B decides after a spike.
- Frame time: WebGPU must not be slower than WebGL at a close view. The towers alone are about equal (below); the rooms decide it.

## Frame time

Slice A, 2026-12-18: four towers, plain glass, no rooms, sky or picture chain. RTX 3070, Windows, 1407 x 1065, MSAA 4.
Milliseconds a frame, from 200 frames drawn back to back and then a wait for the GPU; the median of five runs.

| View | WebGPU | WebGL2 (`?gl`) |
|---|---|---|
| Whole tower, 70 mm | 0.51 | 0.41 |
| Mid, 250 mm | 0.39 | 0.36 |
| Close, 900 mm | 0.37 | 0.29 |

- The CPU sets these times on both backends. The GPU waits.
- The GPU timer queries disagreed by ten times with these numbers on a mostly idle GPU. Use the back-to-back method.
- No phone or Mac is measured yet.
