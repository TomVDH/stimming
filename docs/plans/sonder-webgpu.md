# Sonder on WebGPU and TSL

Status: WebGPU primary (Tom, 2026-12-21, `stimming-01c0`). Parity work continues under `stimming-46nv`.

## Room shading profile (`stimming-ecb1`, 2026-12-21)

Native WebGPU, 1574 × 952, `?dev&qa&tower=0&stats`, furnished rooms, still camera at y 42 and yaw 0. Wait for the mirror to finish before timing. Halt the loop, turn off cuts and wobble, call `aim()` and `place(0, true)` after changing the lens. Time `draw()` through `renderer.backend.device.queue.onSubmittedWorkDone()`. Pass timestamps overlap on this device, so do not sum them.

At 250 mm a frame without the living, bedroom, street and office draws took about 13 ms against 110 ms with them. With the scene skipped, the post chain took about 6–9 ms including submission. In that control, skipping bokeh, bloom or SMAA individually moved the median by less than 1 ms. Empty inputs make these control runs cheaper than a real picture. With room draws skipped, dropping the far city and towers saved about 1 ms.

The glass panes are opaque. Drawing them after the solid architecture lets the depth test reject hidden pixels before shading a room. Compare `renderOrder` 0 and 1 on each near face, alternating which draws first. A separate depth prepass did not pay for its extra draws. Keep the full shader on the hero. Repeat the bench on an idle machine before treating a timing as a budget: some runs had large stalls.

The original Sonder runs on three.js 0.170.0 and `WebGLRenderer`. Its looks are GLSL strings; many are patched into built-in materials.
WebGPURenderer does not run those. A port rewrites them as TSL node modules.

## Rules

1. `sonder/index.html` runs `gpu/main.js`. Bring fixes here first. `next.html` forwards to it. `webgl.html` retains the GLSL version for PSX, egg and alternate tower previews.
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

## Rooms: the port method (slice B spike, 2026-12-18)

Choice: our own generator reads the GLSL and writes the TSL. No hand port. three's transpiler is not used: it reads 162 of 164 items, and its output is not safe.

| File | What |
|---|---|
| `shared/megacity/near/rooms.js` | The GLSL: the one source, for both renderers |
| `shared/megacity/near/rooms-tsl.gen.mjs` | The generator. Run `node shared/megacity/near/rooms-tsl.gen.mjs` after each change to the GLSL |
| `shared/megacity/near/rooms-tsl-fns.js` | The output, 599 KB (101 KB gzipped), with one variant for each use that differs. Never edit it |
| `shared/megacity/near/rooms-tsl.js` | `makeRooms(THREE, TSL, U, { book, look })`: the material, the light material, `dress(tower)`, `update()` |
| `sonder/gpu/lab-rooms.html` | The TSL beside its WebGL twin, with the difference. Query: the top of `lab-rooms.js` |

Faults of the transpiler, which the generator corrects:

1. A bare `return;` becomes a JavaScript return, so the shader does not stop there.
2. A local that is not reassigned becomes a plain node, read late. It sees later changes to a global.
3. `out` and `inout` parameters do not write back through a function with a layout. They travel in globals.

Rules for three 0.186.1:

- A TSL `property()` used inside a function with a layout becomes a local of that function. It does not share.
- A small node that declares through the builder's own `getVar` gives one global on WebGPU and on WebGL2.
- three keeps the code of a function with a layout per backend. Make the functions anew in each material build.
- three drops the call of a `void` function with a layout, with no warning. `CallNode` in `tsl-parts.js` writes the line.
- three writes `select()` as an `if` block. `pick` in `tsl-parts.js` writes a ternary, or WGSL's `select()`; a side that calls a function keeps its `if` on WebGPU.
- WebGPU and WebGL round `sin()` differently, and `rmHash` uses it. The same window can get other details on WebGPU. `?hash` in the lab gives both sides a hash with no sine.
- `book.flush()` uploads the whole room texture. `rooms.upload(renderer)` sends only the changed rows, on both backends.
- three's `compileAsync` compiles one shader after the other. Four calls at once compile in parallel: `rooms.compile` does that.
- Run the generator after each merge that changes the GLSL. It stops on a GLSL built-in that it does not know.
- `folk-tsl.js` bakes the figures. The generator writes `folk-tsl-fns.js` from `folk.js`.
