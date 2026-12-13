# Shared 2D fluid (`shared/fluid2d.ts`)

Status: raw WebGL2 runner built (Tom, 2026-12-13: "2 lets do it"); the three.js runner and ports wait · Beans: stimming-3h78, stimming-48hk

Read-only comparison of the two main-shelf 2D stable-fluid targets in TypeScript: [foamfluid.ts](../../flarestack/src/sea/foamfluid.ts) (Flare stack) and the K5 2D fluid in [oilslick/src/main.ts](../../oilslick/src/main.ts) (Oil slick).
This note covers [ts-shared-fx.md](ts-shared-fx.md) Track A item 3 and [shared-modules.md](shared-modules.md) Phase 4 (`fd` prefix).
Scope (Tom, 2026-12-06): main shelf and Slate toys only. Lab toys, including `salmonrun/src/sim/fine.ts`, are out.

## 1. Pass-by-pass comparison

Both toys implement Stam stable fluids on a 2D GPU grid. Zero passes match word for word between Flare stack and Oil slick because of renderer dialect, coordinate scaling, and boundary rules.

### Setup and targets

| Aspect | Flare stack ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts)) | Oil slick ([oilslick/src/main.ts](../../oilslick/src/main.ts)) | Match |
|---|---|---|---|
| Renderer | three.js 0.170 `WebGLRenderer` (WebGL2); `ShaderMaterial` + `PlaneGeometry(2, 2)` + `OrthographicCamera` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L119-L130)) | Raw WebGL2 (`#version 300 es`); full-screen `gl_VertexID` triangle, local `compile`/`target`/`draw` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L97-L136), [oilslick/src/main.ts](../../oilslick/src/main.ts#L340-L395)) | Different |
| Texture formats | `RGBAFormat` + `HalfFloatType` on all 9 targets (`velA/B`, `dyeA/B`, `prsA/B`, `div`, `curl`, `hat`), `LinearFilter`, `ClampToEdgeWrapping` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L107-L112)) | Probed `renderable()`: `vel` uses `RG16F` (fallback `RGBA16F`); `pres`, `div`, `film` use `R16F` (fallback `RGBA16F`), `texStorage2D`, `LINEAR`, `CLAMP_TO_EDGE` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L108-L121), [oilslick/src/main.ts](../../oilslick/src/main.ts#L362-L375)) | Different |
| Grid size | Fixed square `768 x 768` (`N = 768`, `FLUID_L = 512` m, `DX = 512/768`) for both velocity and dye; ~42.5 MB VRAM ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L9-L10)) | Dynamic, aspect-matched (`A = W / H`). Film: `dh = clamp(H * 0.55 * rungK, 220, 760)`, `dw = round(dh * A)`. Velocity/pressure/div: `sh = clamp(dh / 3, 80, 220)`, `sw = round(sh * A)` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L399-L416)) | Different |
| Boundary rules | Open / clamped edges (`ClampToEdgeWrapping` and `clamp(p, 0, TOP)`) | Closed walls: zero velocity on the 1-cell border; Neumann pressure via clamped `texelFetch` | Different |
| Iteration counts | `JACOBI = 16` (even; warm-started at `1.0`); recursive substep when `dt > 0.05` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L12), [foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L137-L152)) | `JACOBI = 24` (even; warm-started with `uKeep = 0.8` on sweep 0, `1.0` after); no substep (`dt <= 1/30`) ([oilslick/src/main.ts](../../oilslick/src/main.ts#L146), [oilslick/src/main.ts](../../oilslick/src/main.ts#L471-L475)) | Different |

### Passes

| Pass | Flare stack ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts)) | Oil slick ([oilslick/src/main.ts](../../oilslick/src/main.ts)) | Match |
|---|---|---|---|
| Advect (velocity) | Fused into `forceFS` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L30-L34)). Single bilinear trace `vUv - vel * uDt / L`, `L = 512`, open edges | Dedicated `ADV_FS` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L148-L160)) after `FORCE_FS`. Aspect trace `vUv - uDt * v / vec2(uA, 1.0)`, 4-tap neighbor diffusion (`uVisc`), zero velocity on 1-cell border | Different |
| Advect (dye / film) | Two-pass clamped MacCormack: `CARRY_FS` + `dyeFS` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L80-L95)) on 2-channel `RG` dye at `768 x 768` | Single-pass 9-tap Catmull-Rom `CUBIC` inside `FILM_FS` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L197-L207), [oilslick/src/main.ts](../../oilslick/src/main.ts#L240-L268)) on 1-channel `R` film at 3x finer grid (`dw x dh`), fused with radial divergence thinning | Different |
| Curl | Dedicated `CURL_FS` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L62-L68)): clamped `texelFetch` central difference divided by `2.0 * DX` | None | Different |
| Vorticity | Dedicated `VORT_FS` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L69-L78)): gradient of `abs(curl)` normalized with `+ 1e-5`, impulse `uDt * 2.0 * DX * vec2(n.y, -n.x) * w` | None | Different |
| Divergence | `DIV_FS` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L44-L49)): `0.5 * (r - l + t - b)` via `texture2D` at `vUv +- PX` (cell width folded out) | `DIV_FS` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L161-L171)): `0.5 * ((R - L) / uH.x + (T - B) / uH.y)` via clamped `texelFetch` with `uH = (A/sw, 1/sh)` | Near copy |
| Pressure | `JACOBI_FS` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L50-L55)): 16 sweeps, `(l + r + b + t - div) * 0.25` via `texture2D` at `+- PX`, warm-start `1.0` | `JAC_FS` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L173-L186)): 24 sweeps, anisotropic `(((L + R) * k.x + (B + T) * k.y) * uKeep - div) / (2 * (k.x + k.y))`, `k = 1 / (uH * uH)` via clamped `texelFetch`, `uKeep = 0.8` on sweep 0 | Near copy |
| Gradient | `PROJECT_FS` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L56-L61)): `vel - 0.5 * vec2(r - l, t - b)` via `texture2D` at `+- PX`, open edges | `GRAD_FS` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L187-L196)): `vel - 0.5 * vec2((R - L) / uH.x, (T - B) / uH.y)` via `texelFetch`, zero velocity on 1-cell border | Near copy |
| Splat (forces & sources) | Procedural only. Breaking crests (`spillAll(p, 0.0).x * uBreak` along `(0.939, 0.343)`) and self-stirring `wtNoised` curl in `forceFS` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L35-L42)); foam and streak injection in `dyeFS` ([foamfluid.ts](../../flarestack/src/sea/foamfluid.ts#L96-L103)) | Interactive + ambient. Up to 6 pointer segments (`uSeg`, `uSegV`) and curl `breeze()` in `FORCE_FS` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L213-L238)); up to 8 radial pushes and Gaussian drop sources in `FILM_FS` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L251-L266)); initial noise slick in `SEED_FS` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L270-L290)) | Different |
| Dissipation | Velocity `exp(-uDt * 0.35)` in `forceFS:34`; foam `exp(-uDt / 10.0)` and streak blend `clamp(uDt * (0.05 + 2.0 * core), 0, 1)` in `dyeFS:100-102`; pressure keeps `1.0` | Velocity `uDamp = exp(-dt / 2.5)` and diffusion `uVisc = 1 - exp(-dt * 2)` in `ADV_FS:159,460-461`; pressure `uKeep = 0.8` on sweep 0 in `JAC_FS:184,473`; film conserved (no passive decay, clamped `[0, 4]`) | Different |

### Other main-shelf and Slate 2D grid fluid candidates

Scanned all 132 main-shelf (`sub == null`) and Slate (`slate == true`) toys in [toys.json](../../toys.json) for grid advection and divergence/projection passes.

| Toy | Shelf (tier) | File | Renderer | Solver summary |
|---|---|---|---|---|
| Marbling | Main | [marble/index.html](../../marble/index.html#L466-L530) | Raw WebGL2 | Word-for-word origin of Oil slick's K5 (`ADV_FS`, `DIV_FS`, `JAC_FS`, `GRAD_FS`, `CUBIC`) |
| Wind tunnel | Main (A) | [windtunnel/index.html](../../windtunnel/index.html#L305-L435) | Raw WebGL2 | MacCormack velocity/smoke, implicit viscosity Jacobi, curl, vorticity, `R32F` pressure/div, obstacle mask |
| Schlieren candle | Main | [schlieren/index.html](../../schlieren/index.html#L309-L430) | Raw WebGL2 | Advect velocity, curl, vorticity + thermal buoyancy, open-top divergence/Jacobi/project, MacCormack heat |
| Ship launch | Main (S) | [launch/index.html](../../launch/index.html#L1497-L1650) | three.js 0.170 (WebGL2) | Ground cloud `makeFluid(512, 160)`: advect, force, divergence, Jacobi, gradient, density advect/inject |
| Beer pour | Main (S) | [beer/src/scene/plume.ts](../../beer/src/scene/plume.ts#L23-L130) | three.js 0.186 (WebGPU/TSL) | 2D jet-plane fluid: advect, curl, vorticity, masked divergence/Jacobi/gradient, dye (unreferenced WebGL2 copy in `beer/plume.js`) |
| Cauldron | Main (S) | [cauldron/src/sim/fluid.ts](../../cauldron/src/sim/fluid.ts#L10-L142) | CPU (`Float32Array`) | `128 x 128` circular-mask soup flow: vorticity, midpoint advection, Gauss-Seidel SOR |
| Jet hover | Slate (S) | [jethover/heat2d.js](../../jethover/heat2d.js#L59-L225) | three.js 0.186 (WebGPU/TSL) | 2D compute heat plume: advect, curl, vorticity, open-top divergence/Jacobi/project, MacCormack heat |

Excluded from this list: Lab and Archive toys (such as `salmonrun/src/sim/fine.ts`), 3D K3 volume fluids (`fire`, `ink`, `spark`, `starchart/fluid.js`, `cauldron/src/scene/fire-solver.ts`, `flarestack/src/scene/flame.ts`, `icebreach/plume.js`, `jethover/gas.js`, `tablecloth/fire.js`), and non-projection 2D flows (`windmap`, `vortex`, `chamber`, `putty`, `washer`, `pool`, `lavacoast`).

## 2. Toy state fed into each fluid

### Flare stack

Call sites: [sea.ts](../../flarestack/src/sea/sea.ts#L249-L290) creates and steps the fluid; [loop.ts](../../flarestack/src/loop.ts#L20-L45) drives `stepSea()` and `runSea()`; [bar.ts](../../flarestack/src/ui/bar.ts#L59-L94) and [tune.ts](../../flarestack/src/tune.ts#L1-L4) feed UI controls.

| Source | Input | How it reaches the fluid |
|---|---|---|
| Uniforms | `uTime`, `uDt`, `uBreak` | `uTime` shares `seaU.uTime` (`stepSea` adds `step * pace * 0.6`). `uDt` is `min(dt, 0.05)` with recursive halving when `dt > 0.05`. `uBreak = smoothstep((weather - 0.3) / 0.5) * TUNE.foam` ([sea.ts](../../flarestack/src/sea/sea.ts#L270-L288)) |
| Injected GLSL | `spill` string | `sea.ts:257` passes `uniform float uTime;\n${WATER}\n${SPILL}` so `forceFS` and `dyeFS` evaluate `wtNoised`, `vn`, and `spillAll` with the four `ROLLERS` constants |
| Tune & UI | Weather slider, `TUNE.foam`, FPS, `reduced()` | Weather (`WEATHER0 = 0.35`) and Dev `TUNE.foam` (`0..2`, default `1`) scale `uBreak`. Dev FPS (`24`/`30`/`75`) sets step cadence. `reduced()` holds `pace = 0`; intro `held` pauses `step`. `N = 768`, `FLUID_L = 512`, `JACOBI = 16`, `EPS = 2`, `LIFE = 10` are fixed constants |
| Pointer | None | No pointer input reaches `foamfluid.ts` |
| Readout | `fluid.texture()` | Bound to `seaU.uFluid`, sampled in [sea.ts](../../flarestack/src/sea/sea.ts#L147-L162) at `fu = vP / 512.0 + 0.5` with edge fade `inFluid` |

### Oil slick

Call sites: [oilslick/src/main.ts](../../oilslick/src/main.ts#L400-L492) allocates grids and runs `simStep(dt)`; [oilslick/src/main.ts](../../oilslick/src/main.ts#L574-L643) gathers pointer and drop state; [oilslick/src/main.ts](../../oilslick/src/main.ts#L646-L721) manages sleep, watchdog rungs, resize, shuffle, and clear.

| Source | Input | How it reaches the fluid |
|---|---|---|
| Uniforms (K5 core) | `uA`, `uTex`, `uH`, `uDt`, `uDamp`, `uVisc`, `uKeep` | `A = W / H`, `uTex = (1/SW, 1/SH)`, `uH = (A/SW, 1/SH)`, `uDamp = exp(-dt / 2.5)`, `uVisc = 1 - exp(-dt * 2)`, `uKeep = i ? 1 : 0.8` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L438-L481)) |
| Uniforms (forces & film) | `uK`, `uT`, `uBreeze`, `uN`, `uSeg[6]`, `uSegV[6]`, `uNP`, `uPush[8]`, `uSrc[8]` | `uK = 1 - exp(-dt * 40)`, `uBreeze = reduce ? 0 : 0.006 * rate`. `rate` eases to `0` after 60 s idle (2 s under `reduced()`). `SEED_FS` takes `uRes`, `uSwA`, `uSwB`, `uLong`, `uSeed` |
| Tune & UI | Quality chip, watchdog `rung`, Drop / Shuffle / Clear, `reduced()` | `opts.sky` and `opts.film` affect only `PUDDLE_FS`, not the fluid. `quality()` and watchdog `rung` (`0..2`) resize `W, H` and scale `dh` (`rung ? 0.7 : 1`). `Drop` (or `Space`/`Enter`) adds an expanding push + 0.45 s source. `Shuffle` wipes `vel`/`pres` and re-runs `SEED_FS`. `Clear` wipes `film`/`vel`/`pres` |
| Pointer | Multi-touch `Map<number, PointerState>` | `toP()` maps pointer coordinates to `[0..A, 0..1]`. `gather(dt)` smooths velocity (`lerp` 0.5, capped at `2.5`), packs up to 6 active drag segments (`radius = 0.03`) into `uSeg`/`uSegV`, and turns still presses (`speed < 0.12`) into radial thinning pushes (`radius = 0.045`, `1.6 * hold`) in `uPush` ([oilslick/src/main.ts](../../oilslick/src/main.ts#L595-L620)) |
| Readout | `film.r`, `vel.r` | Bound to `PUDDLE_FS` (`uD`, `uVel`) for thin-film interference and surface-tilt reflection ([oilslick/src/main.ts](../../oilslick/src/main.ts#L495-L511)) |

## 3. Proposed API for `shared/fluid2d.ts`

Follows [shared-modules.md](shared-modules.md), [typescript.md](../standards/typescript.md), and [three-post.ts](../../shared/three-post.ts): strict TypeScript built unbundled to `shared/fluid2d.js`, zero external library imports (`import type` for three.js types only), `fd` GLSL prefix, pure GLSL exports using `texture()` and `texelFetch()`, and two zero-external-import runners (raw WebGL2 on `shared/gl.js`, and three.js WebGL2 taking the `three` namespace as an argument).

```ts
// shared/fluid2d.ts
import type { ShaderMaterial, Texture, WebGLRenderer, WebGLRenderTarget } from 'three';
import type { Pair, Target } from './gl.js';

type Three = typeof import('three');

/** Three.js classes and constants required by createFluid2DThree(). Pass the three namespace. */
export type FluidThree = Pick<
  Three,
  | 'ClampToEdgeWrapping'
  | 'GLSL3'
  | 'HalfFloatType'
  | 'LinearFilter'
  | 'Mesh'
  | 'OrthographicCamera'
  | 'PlaneGeometry'
  | 'RGBAFormat'
  | 'Scene'
  | 'ShaderMaterial'
  | 'WebGLRenderTarget'
>;

export type FluidBoundary = 'closed' | 'open';
export type FluidPrecision = 'half' | 'float';

/** Pure GLSL 9-tap Catmull-Rom lookup: vec4 fdCubic(sampler2D t, vec2 q, vec2 domain). */
export declare const FD_CUBIC: string;

/** Pure GLSL clamped 4-tap MacCormack correction: vec4 fdMacCormack(sampler2D src, sampler2D hat, vec2 uv, vec2 shift, vec2 px). */
export declare const FD_MACCORMACK: string;

export interface FluidKernelOptions {
  /** 'closed' zeroes border velocity and clamps pressure; 'open' clamps reads without border walls. */
  boundary?: FluidBoundary;
  /** True uses anisotropic cell spacing uH (Oil slick, Marbling); false folds unit cell width out (Flare stack). */
  anisotropic?: boolean;
  /** True enables 4-tap diffusion (uVisc) in velocity advection. Default false. */
  viscosity?: boolean;
}

export interface FluidKernelGlsl {
  readonly advect: string;
  readonly curl: string;
  readonly vorticity: string;
  readonly diverge: string;
  readonly jacobi: string;
  readonly gradient: string;
}

/** Builds GLSL ES 3.00 fragment shaders with fd-prefixed helpers for the core 2D passes. */
export declare function fdKernels(opts?: FluidKernelOptions): FluidKernelGlsl;

export interface Fluid2DOptions extends FluidKernelOptions {
  width: number;
  height: number;
  /** Physical domain width and height. Default [1, 1]; set [aspect, 1] for aspect-matched grids, [L, L] for metric grids. */
  domain?: [number, number];
  /** Even Jacobi iteration count. Default 20. */
  jacobi?: number;
  /** First-sweep Jacobi pressure warm-start factor (0.8 in Oil slick, 1.0 in Flare stack). Default 1.0. */
  pressureKeep?: number;
  /** Exponential velocity decay rate in 1/s (0 disables). Default 0. */
  damping?: number;
  /** Explicit 4-tap viscosity rate in 1/s (0 disables). Default 0. */
  viscosityRate?: number;
  /** Vorticity confinement strength (0 skips curl and vorticity passes). Default 0. */
  vorticity?: number;
  /** Maximum dt per substep in seconds (undefined disables substepping). */
  maxStepDt?: number;
  /** Target precision for pressure and divergence. Default 'half'. */
  precision?: FluidPrecision;
}

/* ---------- Raw WebGL2 runner (on shared/gl.js) ---------- */

export interface Fluid2DGLHooks {
  /** Runs after advect (or before advect when forceBeforeAdvect is true). Read vel.r, write vel.w, then call fluid.swapVel(). */
  onForce?: (dt: number, fluid: Fluid2DGL) => void;
  /** Runs after projection. Toys advect and inject dye or film here. */
  onAfterProject?: (dt: number, fluid: Fluid2DGL) => void;
}

export interface Fluid2DGLOptions extends Fluid2DOptions {
  /** True runs onForce before velocity advection (Oil slick, Marbling). Default false. */
  forceBeforeAdvect?: boolean;
}

export interface Fluid2DGL {
  readonly width: number;
  readonly height: number;
  readonly vel: Pair;
  readonly pres: Pair;
  readonly div: Target;
  readonly curl: Target | null;
  readonly formats: { vel: GLenum; scalar: GLenum; pressure: GLenum };
  step(dt: number, hooks?: Fluid2DGLHooks): void;
  resize(width: number, height: number, domain?: [number, number]): void;
  clear(): void;
  swapVel(): void;
  dispose(): void;
}

export declare function createFluid2DGL(gl: WebGL2RenderingContext, opts: Fluid2DGLOptions): Fluid2DGL;

/* ---------- Three.js WebGL2 runner (renderer classes passed in) ---------- */

export interface Fluid2DThreeHooks {
  /** Custom velocity force pass; writes to the target passed in. */
  onForce?: (dt: number, readVel: Texture, writeVel: WebGLRenderTarget, runQuad: (mat: ShaderMaterial, dst: WebGLRenderTarget) => void) => void;
  /** Custom post-projection pass (for example MacCormack dye transport). */
  onAfterProject?: (dt: number, vel: Texture, runQuad: (mat: ShaderMaterial, dst: WebGLRenderTarget) => void) => void;
}

export interface Fluid2DThreeOptions extends Fluid2DOptions {
  /** True skips built-in velocity advect when onForce fuses advection and forcing (Flare stack). Default false. */
  fusedAdvectForce?: boolean;
}

export interface Fluid2DThree {
  readonly width: number;
  readonly height: number;
  velTexture(): Texture;
  pressureTexture(): Texture;
  step(dt: number, hooks?: Fluid2DThreeHooks): void;
  resize(width: number, height: number, domain?: [number, number]): void;
  clear(): void;
  dispose(): void;
}

export declare function createFluid2DThree(
  three: FluidThree,
  renderer: WebGLRenderer,
  opts: Fluid2DThreeOptions,
): Fluid2DThree;
```

### First adopter: Oil slick (`oilslick/src/main.ts`)

Adopt **Oil slick** (main shelf, TypeScript) first, then **Flare stack** (main shelf, S tier, TypeScript) second.

Why Oil slick goes first:
1. **Clean pass boundary today.** Its four K5 passes (`ADV_FS`, `DIV_FS`, `JAC_FS`, `GRAD_FS`) and `CUBIC` contain zero toy-specific logic; `FORCE_FS` and `FILM_FS` are already separate passes. Flare stack fuses velocity advection into `forceFS` with `spillAll()`.
2. **Immediate reuse across four main-shelf toys.** Oil slick's K5 passes are word for word with [marble/index.html](../../marble/index.html#L466-L525), and share raw WebGL2 with `windtunnel/index.html` and `schlieren/index.html`. Proving `createFluid2DGL` first unlocks four of the six GLSL 2D fluid toys on the main shelf.
3. **Cheapest same-frame proof.** Oil slick is a 736-line single-file puddle with deterministic initial state (`slick.seed = 11`) and no 3D scene, FFT ocean, clouds, or grain. Any pixel drift shows directly on screen.
4. **Flare stack follows cleanly.** Flare stack is the three.js FX reference toy ([docs/toys/flarestack.md](../toys/flarestack.md#L29)); adopting `createFluid2DThree` second proves the `curl`, `vorticity`, `maxStepDt`, and `FD_MACCORMACK` paths after the shared module and GLSL conventions are already verified.

## 4. Same-frame proof per toy

Follows [code-health.md](../code-health.md) decision 12 (`<= 1/255` on a few pixels counts as the same frame) and [shared-kit.md](shared-kit.md#L266-L275). For each toy, run the old build against itself first with fixed clock and inputs to confirm bit-stability (fragment-pass WebGL2 fluids have no write race). Only then compare old against new.

| Toy | Fixed setup | Deterministic cases | What to hash and compare | Pass bar |
|---|---|---|---|---|
| Oil slick | `1280 x 720`, DPR `1`, `quality = standard`, `reduced = false`, `opts = { sky: 'grey', film: 0.45 }`, `slick = { seed: 11, swA: [-0.3, 0.1], swB: [-0.08, -0.12] }`, fixed `dt = 1/60` | 1. Idle breeze at steps `0, 1, 60, 180`. 2. Synthetic drag `(0.3A, 0.4) -> (0.7A, 0.6)` over 15 frames, 30-frame hold at `(0.5A, 0.5)`, fixed `addDrop(0.4A, 0.55)`, then 60 frames. 3. Resize to `900 x 600` at frame 60, step 10 frames | 1. RGBA8 screen canvas: SHA-256 hash + per-pixel max channel delta. 2. `gl.readPixels` from `vel.r`, `pres.r`, and `film.r` FBOs: SHA-256 hash of raw buffer + `maxAbsDiff` | Old vs old: `0` px differ. Old vs new: `0` px (or `<= 1/255` on a few pixels if shader order changes); FBO `maxAbsDiff < 1e-4` |
| Flare stack | `1280 x 720`, DPR `1`, `?hour=day`, cut `V1`, `weather = 0.75` (so `uBreak > 0`; default `0.35` produces almost no roller break), `TUNE.foam = 1`, `uGrain = 0`, fixed `dt = 1/30` (sea `dt = 0.02`) | 1. Steps `1, 30, 120` at `dt = 1/30`. 2. One large step `dt = 0.08` to prove recursive substepping (`dt > 0.05`) | 1. Direct `renderer.readRenderTargetPixels` on `dyeA` (`r` foam, `g` streak) and `velA` (`rg`): SHA-256 of `Uint16Array` + per-channel `maxAbsDiff`. 2. Full-scene RGBA8 canvas at step `120` with `uGrain = 0` | Old vs old: `0` px differ. Old vs new: `0` bit diff on `dyeA`/`velA` (or `maxAbsDiff < 1e-4` if `PX` switches to `texelFetch`); full frame `<= 1/255` on a few pixels |

## 5. Risks

### Precision and half float (`16F` vs `32F`)

- **Half-float mantissa limits.** IEEE 754 `float16` gives 10 mantissa bits (`eps ~ 9.77e-4`), max `65504`, min normal `6.1e-5`. Small pressure increments in high-iteration Jacobi solves stall when `|dp| < 1e-3 * |p|`. Wind tunnel already uses `R32F` for pressure and divergence for this reason ([windtunnel/index.html](../../windtunnel/index.html#L819)); `precision: 'float'` must remain an opt-in option.
- **Divergence scaling and clipping.** Oil slick computes `div` with physical `/ uH` (`uH.y ~ 1/220`) and `k = 1 / (uH * uH) ~ 48400` in `highp` ALU. Storing unscaled `div` in `R16F` is safe while speed is capped at `2.5` (`|div| <= ~550`), but larger grids (such as `768 x 768`) or uncapped impulses would approach `float16` overflow if physical `1/uH` scaling were forced on them. Keep the `anisotropic` switch so isotropic grids can fold cell width out.
- **Vorticity underflow.** `CURL_FS` stores `w` in `HalfFloatType`. On mobile GPUs that flush half-float subnormals to zero, very weak eddies (`|w| < 6.1e-5`) vanish before `VORT_FS` reads them.
- **Narrow format support.** Drivers that expose `EXT_color_buffer_half_float` sometimes reject `RG16F` or `R16F` FBOs while accepting `RGBA16F`. `createFluid2DGL` must probe `renderable()` with `RGBA16F` fallback (as Oil slick does). Do not switch Flare stack from `RGBAFormat` to `RGFormat`/`RedFormat` in the adoption commit: save that ~24 MB VRAM cut for a separate, verified step.

### Raw WebGL2 against three.js

- **GL state cache hazard.** Three.js `WebGLRenderer` caches VAO, program, active texture units, FBO, viewport, and blend/depth flags. Running raw `gl.*` inside a three.js scene corrupts that cache unless `renderer.resetState()` brackets every call. Keep two thin runners (`createFluid2DGL` and `createFluid2DThree`) over shared GLSL strings rather than calling raw WebGL2 inside three.js toys.
- **GLSL 1.00 vs GLSL 3.00 wrappers.** Raw WebGL2 uses `#version 300 es` (`in vec2 vUv; out vec4 o; texture()`). Three.js 0.170 `ShaderMaterial` accepts `glslVersion: THREE.GLSL3` so both runners compile identical fragment bodies, *except* toy-injected chunks like Flare stack's `WATER`/`SPILL` or `forceFS`/`dyeFS` that still write `texture2D()` and `gl_FragColor`. Either keep `fd` helper chunks pure (`texture()`/`texelFetch()`, no `gl_FragColor`) and let `createFluid2DThree` compile its own passes with `GLSL3` while toy hooks keep their own `ShaderMaterial` version, or update toy hooks in a separate step.
- **Texel-center rounding (`PX` vs `texelFetch`).** Flare stack bakes `const float PX = 0.00130208` (`(1 / 768).toFixed(8)`) and samples neighbors with `texture2D(t, vUv +- vec2(PX, 0.0))` in `DIV_FS`, `JACOBI_FS`, and `PROJECT_FS`. Switching those three passes to integer `texelFetch(t, clamp(c +- 1))` eliminates that `1e-9` UV drift, which can shift a few half-float texels by 1 ULP across 16 Jacobi sweeps. Expect and measure that delta in the Flare stack proof.
- **Resource leaks and context loss.** `foamfluid.ts` currently provides no `dispose()` (leaking 9 targets, 8 materials, and 1 geometry). Both runners must expose `dispose()` and `clear()`, and `createFluid2DGL` must tolerate context loss via `shared/gl.js` `onContextLoss`.
- **WebGPU / TSL boundary.** `beer/src/scene/plume.ts` and `jethover/heat2d.js` run on three.js 0.186 WebGPU/TSL compute/node materials and cannot consume GLSL strings. Leave them out of `shared/fluid2d.ts` (matching decision 13 for `shared/fire.js`).
