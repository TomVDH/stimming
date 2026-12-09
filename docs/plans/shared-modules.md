# Shared modules: remaining five candidates

Status: proposed · Epic: `stimming-3s8z` · Beans: `stimming-u5tu`, `stimming-y6mo` · Drafted 2026-12-03.

This plan covers the five remaining unbuilt shared modules after `shared/voices.js`, `shared/pointer.js`, and `shared/noise.js` landed in `6ea9c8a0`. It extends [modularize.md](modularize.md), [shared-kit.md](shared-kit.md), [shared-shaders.md](shared-shaders.md), and [inventory-stack.md](../inventory-stack.md).

## Context and scope lock

- Only `shared/`, `tests/`, `docs/`, and `.beans/` change when executing these phases.
- Zero individual toy edits happen here. Toys adopt each module later, one toy per chat, with a same-frame check ([code-health.md](../code-health.md)).

## Module contract

1. Strict TypeScript sources in `shared/`, built without bundling to a sibling `.js` at the same URL (Tom, 2026-12-06; [code-health.md](../code-health.md) decision 15). Steps: [typescript.md](../standards/typescript.md), Shared FX modules.
2. Zero external imports. Three.js classes (`THREE`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `OutputPass`, `RoomEnvironment`, `PMREMGenerator`) pass in as arguments, matching `shared/fire.js` and `shared/grade.js`.
3. GLSL modules export pure GLSL strings with no uniforms, no varyings, and no `main()`. They use `texture()` rather than `texture2D()`/`gl_FragColor` so identical strings compile in raw WebGL2 (`#version 300 es`) and three.js `ShaderMaterial`.
4. Unique two-letter GLSL prefixes prevent symbol collisions:
   - `sd` for `shared/sdf.js`
   - `pb` for `shared/pbr.js`
   - `fd` for `shared/fluid.js` (avoids `fl`, owned by `shared/flare.js`)
   - `vl` for `shared/volume.js`
   - `tp` for `shared/three-post.js`

---

## Phased build plan

### Phase 1: `shared/three-kit.js` (62 + 31 + 13 toys)

Audited against `pins/index.html` (`fitRenderer`), `balloons/index.html` and `broodsnijder/main.js` (`RoomEnvironment` + `PMREMGenerator`), `aquarium/scene.js`, `ascent/rocket.js`, and `beer/src/main.ts` (`pagehide` teardown).

- `disposeObject(root, { textures = false, skip })`: traverses `Object3D` or `Scene`, respects `skip?.(obj)`, disposes `geometry` and `material` (single or array), and optionally disposes deduplicated material texture maps (`map`, `normalMap`, `roughnessMap`, `metalnessMap`, `emissiveMap`, `aoMap`, `alphaMap`, `envMap`).
- `disposeRenderer(renderer, { scene, targets = [], extras = [], onHide = true })`: returns an idempotent `dispose()` function and attaches a `{ once: true }` `pagehide` listener when `onHide` is true (cleaned up if called manually first).
- `roomEnv(renderer, RoomEnvironment, PMREMGenerator, { sigma = 0.04, scene })`: bakes a PMREM environment map, disposes temporary room geometry/materials and `PMREMGenerator` immediately, and returns `{ texture, target, dispose() }`.
- `fitRenderer(renderer, panel, { maxDpr = 2, budget = Infinity, low = () => false, onSize, onQualityReset })`: uses `pixelRatio` and `onQuality` from `./stim.js`, observes `panel` with `ResizeObserver`, listens to `'perf-low'`, and returns `{ resize(), dispose() }`.
- Unit tests: `tests/shared-three-kit.test.mjs`.

### Phase 2: `shared/three-post.js` (50 toys; advances `stimming-u5tu`)

Started 2026-12-06 as strict TypeScript, `shared/three-post.ts` (`stimming-v8nb`): `bloomPass`, `lensDirt`, `filmGrade`, `dofPass`, lifted from Observatory with the same shader text. Railgun now uses the shared bloom pass and the shared `FILM_GRADE` core while keeping its K2-only effects local (`stimming-hvy3`). Still not built: `BICUBIC_GLSL` as a public export, `createComposer`, `calmCap`, and the full option set for matching Launch/Fireworks.

Audited against `railgun/src/post/bloom.ts`, `observatory/src/post/bloom.ts`, `fireworks/index.html`, `canal/index.html`, and `shared/flashguard-three.js`.

- `BICUBIC_GLSL`: pure GLSL B-spline bicubic lookup (`tpBsw`, `tpBic`) matching the six bicubic toys tracked in `stimming-u5tu`.
- `makeLensDirt(CanvasTexture, NoColorSpace, { seed = 7, width = 512, height = 320 })`: deterministic Mulberry32 generator drawing soft smudges, specks, and fine hairs.
- `bloomPass(UnrealBloomPass, Vector2, opts)`:
  - Sets round Gaussian blur coefficients (`sigma = KERNEL_RADIUS / sigmaDiv`, default `2.5`) across `separableBlurMaterials`.
  - Wraps `setSize(w, h)` with quality/mobile scale (`high` 1, `standard` 0.7, narrow/rung 2 `0.5`, reading `quality()` from `./stim.js`).
  - Optional `smoothWidth` override on `highPassUniforms`.
  - Optional `bicubic: true` composite patch replacing bilinear `blurTexture1..5` reads with `tpBic`.
  - Optional `halation` tints on `bloomTintColors[3]` (`1.0, 0.72, 0.55`) and `[4]` (`1.0, 0.55, 0.38`).
  - Optional `dirt` lens texture (`tDirt`, `uDirtK`) disposed inside `bloom.dispose()`.
  - Optional `calmCap` synced via `onCalm()` from `./stim.js`, unsubscribed on `dispose()`.
- `createComposer(renderer, classes, opts)`: builds a HalfFloat `WebGLRenderTarget` (guarding against double-MSAA when `renderer.getContextAttributes?.()?.antialias` is already true, avoiding `stimming-orpt`), wires `RenderPass`, optional `bloomPass`, `gradePass` (`shared/grade.js`), and `OutputPass`, and returns `{ composer, target, renderPass, bloom, grade, setSize, render, dispose }`.
- Unit tests: `tests/shared-three-post.test.mjs`.

### Phase 3: `shared/sdf.js` + `shared/pbr.js` (34 + 18 toys)

Audited against `morpher/src/main.ts`, `gasgiant/cabin.js`, `whiteout/shaders.js`, `frietkot/figures.js`, `cloudbottle/scene.js`, `kintsugi/index.html`, and `tornado/line.js`.

- `shared/sdf.js` (`sd` prefix):
  - `SDF_OPS`: `sdSmin(a, b, k)`, `sdSmax(a, b, k)`, `sdSsub(a, b, k)`.
  - `SDF_2D`: `sdCircle(p, r)`, `sdBox2(p, b)`, `sdRBox2(p, b, r)`, `sdSeg2(p, a, b)`, `sdCapsule2(p, a, b, r)`, `sdTaper2(p, a, b, ra, rb)`.
  - `SDF_3D`: `sdSphere(p, r)`, `sdBox3(p, b)`, `sdRBox3(p, b, r)`, `sdSeg3(p, a, b)`, `sdCapsule3(p, a, b, r)`, `sdCyl(p, r, h)`.
  - `SDF`: full combined bundle.
- `shared/pbr.js` (`pb` prefix):
  - `PBR_FRESNEL`: `pbFresnel(c, f0)`, `pbFresnel3(f0, c)`, `pbFresnelRough(f0, c, rough)`.
  - `PBR_GGX`: `pbGgxD(nh, a)`, `pbVisSmith(nl, nv, a)`, `pbSpec(n, v, l, f0, a)`, `pbBrdf(n, v, l, base, rough, metal)`.
  - `PBR`: full combined bundle.
- Unit tests: `tests/shared-sdf-pbr.test.mjs`.

### Phase 4: `shared/fluid.js` + `shared/volume.js` (31 + 15 toys; advances `stimming-y6mo`)

Audited against `oilslick/src/main.ts` (K5 2D fluid), `cloudbottle/fluid.js` (raw WebGL2 3D atlas), `forge/steam.js`, and `volcano/plume.js` (three.js WebGL2 3D atlas).

- `shared/fluid.js` (`fd` prefix):
  - Pure GLSL kernels: `FLUID_CUBIC` (`fdCubic` 9-tap Catmull-Rom), `FLUID_ADVECT_FS`, `FLUID_DIV_FS`, `FLUID_JACOBI_FS`, `FLUID_GRAD_FS`.
  - `createFluid2D(gl, { width, height, aspect = 1, jacobi = 24, closed = true })` built on `./gl.js`: uses `renderable()` to pick `RG16F`/`R16F` with `RGBA16F` fallback, runs `advect`, optional `onForce` hook, and Jacobi `project`, and exposes `step`, `resize`, `clear`, `swapVel`, `dispose`.
- `shared/volume.js` (`vl` prefix; renderer-neutral across raw WebGL2 and three.js WebGL2 copies):
  - `volumeLayout({ nx, ny, nz, tc = 8, cell = 1, bmin = [0, 0, 0] })`: computes atlas dimensions and grid bounds.
  - `volumeAtlasGlsl(layout)`: emits `VL_NX`, `VL_NY`, `VL_NZ`, `VL_TC`, `VL_NF`, `VL_ATLAS`, `VL_CELL`, `VL_BMIN`, `VL_BMAX`, plus `vlCellOf`, `vlFetch`, `vlTuv`, `vlSample`, `vlHash31`, `vlNoise3`.
  - `volumeKernelGlsl(layout, { boundary = 'floor', mask = false })`: emits shared `curl`, `diverge`, `jacobi`, and `project` fragment shaders for `'floor'`, `'open'`, `'closed'`, or `'mask'` boundaries; toys keep only their own `advectVel` and `advectDye` emitters.
  - `volumeLightGlsl({ steps = 3 })`: emits `vlLightTau` shadow march designed to feed `smLight()` and `smPhase()` in `./smoke.js`.
  - Zero-external-import runners: `createVolumeGL(gl, layout, opts)` (on `./gl.js`) and `createVolumeThree(renderer, THREE, layout, opts)` (takes `THREE` as argument).
- Unit tests: `tests/shared-fluid-volume.test.mjs`.

### Phase 5: `shared/samples.js` (7+ toys)

Audited against `fireworks/index.html`, `launch/index.html`, `railgun/src/sound/wind.ts`, `scope/index.html`, `sonar/index.html`, `trainride/src/sound/sound.ts`, and `window/index.html`.

- `trimSilence(buffer, threshold = 0.002)`: scans channel 0 from both ends and returns `{ start, end, duration }` in seconds for seamless MP3 looping.
- `createSampleBank(source, { concurrency = 4, retries = 0, retryDelay = 500, cancelOnHide = true, fetcher = fetch })`:
  - Accepts an `audioKit()` object, `BaseAudioContext`, or getter function.
  - Deduplicates concurrent `load(url, opts)` calls, decodes via `decodeAudioData`, caches resolved `AudioBuffer`s, and evicts failed or aborted entries so later loads retry cleanly.
  - Aborts in-flight fetches on `document.hidden` when `cancelOnHide` is true (`cancelPending()`).
  - Exposes `load`, `loadAll`, `cancelPending`, `get`, `has`, `delete`, `clear`, and `dispose`.
- Unit tests: `tests/shared-samples.test.mjs`.

---

## Open decisions before implementation

Settle these before building the modules above:

1. **Batching:** Build all five phases in sequence (one commit per phase or one combined branch), or start with a subset (such as Phases 1 to 3)?
2. **Bicubic in raw WebGL2 (`shared/glow.js`):** Add an optional `{ bicubic: true }` flag to `bloomChain()` alongside `shared/three-post.js`, or keep bicubic in `shared/three-post.js` only?
3. **`fitRenderer()` home:** Keep `fitRenderer()` in `shared/three-kit.js` only, or also re-export it from `shared/stim.ts` (as originally sketched in [code-health.md](../code-health.md))?
4. **`shared/devrows.js` entries:** Add `DEV_ROWS` tables for `threePost` and `volume` when those modules land, or wait until the first toy adopts each?
5. **Cross-toy modules:** Leave `nvg/tube.js` and `frietkot/figures.js` inside their owner toy folders for now, or promote either to `shared/`?

---

## Verification and commit workflow

Each implementation phase runs in an isolated git worktree off `main`:

1. Symlink `node_modules` into the temp worktree.
2. Run `npm run build` (generates compiled `shared/*.js` artifacts required by tests).
3. Run `npm run check` (`24/24` TypeScript projects, 0 errors, validating every new `shared/*.ts` through `shared/tsconfig.json`).
4. Run `node --test tests/*.test.mjs` (existing suite plus new `tests/shared-*.test.mjs`).
5. Remove the temp `node_modules` symlink, commit via `./tools/commit.sh -m "..." --no-push -- <paths>...`, remove the worktree, merge `--no-ff` into `main`, delete the feature branch, and push `origin/main`.
6. Update [code-health.md](../code-health.md), [inventory-stack.md](../inventory-stack.md), `stimming-u5tu`, and `stimming-y6mo` in the same commit as the corresponding phase.
