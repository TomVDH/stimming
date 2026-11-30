# Soup cauldron on three.js, plan 2: the soup

Status: draft, waiting for Tom's review · Bean: `stimming-n4iu`

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. One session builds this, task by task, in the shared checkout on `main`. Steps use checkbox (`- [ ]`) syntax.

**Goal:** The core soup of today's cauldron on `cauldron/next.html`: tint, films, ripples, flow, drain and fill, with the wet look and see-through depth.

**Architecture:** The CPU parts (the 128 × 128 flow, the emit queue and mean colour, the drain machine) become plain TypeScript modules with node tests. The GPU parts (the dye field and the ripples) become render-target passes in TSL, as the fire solver did, each with a readback probe. The surface is one disc mesh: ripples displace it, and its node material shades the core look. A stand-in input lets Tom judge it before ingredients exist: a drag stirs, a click splashes a colour.

**Tech Stack:** three.js 0.186.1 WebGPU and TSL, TypeScript, `node --test`.

**Spec:** `docs/plans/cauldron-three.md`. Source of truth for every value: `cauldron/index.html` (line numbers below are from 2026-11-29).

## Global Constraints

- Everything in plan 1's Global Constraints holds (`docs/plans/cauldron-three-base.md`).
- Units as today: soup units put the soup's radius at 1; the dye domain extent `FE = 1.04`; world xz to soup uv is `xz / soupR(level) / FE * 0.5 + 0.5`.
- Sizes as today: flow `FN = 128`; dye `DN = [384, 768, 1024]` by detail level; ripples `RN = 256`; ripple substeps at 120 Hz, at most 6 a frame.
- Fresh broth: `oklch(0.56 0.1 78)` (`BROTH`).
- Extra effects stay out (marbled relief, skin rafts and holes, caustics, boiling down, bursts, spatter, wall foam, steam, reflections of things). They come back after the swap.
- Each look (surface, tint, fat, glitter, skin, drain) is its own change that Tom judges.

## Review Focus

1. A click splash at the rim (soup uv near 0 or 1): no colour leaks outside the disc; outside writes the mean, as today (`DYE_FS`, `:2165`).
2. A long stir at full speed: the flow stays finite (no NaN), and `omega` settles when the drag stops.
3. A drain started mid-stir: the whirl takes over, the level runs down and back, and the broth comes back fresh.
4. A detail change mid-play (`DN` 768 to 384): the old dye copies across, as `runDye(0, old, new)` does today.
5. The WebGL2 path: the dye and ripple probes pass on `?gl` as well as WebGPU.

---

### Task 1: Windows check with the fire (carried from plan 1)

- [ ] **Step 1:** Ask Tom to open `https://tomvdh.github.io/stimming/cauldron/next.html` on Windows with a cold cache, in Chromium and Zen, and say how long the first frame takes.
- [ ] **Step 2:** Add the result under "Windows compile" in `docs/toys/cauldron.md`; commit with the next task's commit.

### Task 2: The tint queue and the mean colour

**Files:** Create `cauldron/src/sim/tint.ts`; Test `tests/cauldron-tint.test.mjs`.

**Interfaces:**
- Produces:
  - `type Emit = { x: number; z: number; r: number; mass: number; tint: [number, number, number] | null; type: 0 | 1 | 2 | 3 | 4 }` (type 0 tint, 1 fat, 2 glitter, 3 skin, 4 skin hole)
  - `createTint(): { emit(e: Emit): void; take(n: number): Emit[]; mean(): [number, number, number, number]; thick(): number; reset(): void }`
  - `lab(lch: [number, number, number]): [number, number, number]` (OKLCH to OKLab, as `lab()` in `cauldron/index.html`)
- Port of `emit` (`:5225`), `mean`/`resetMean` (`:4941-4942`) and `thick()` (`:4945`). Type 0 adds `lab(tint) * mass` to the mean with weight `mass` and queues `amount = mass / r²`; other types queue the raw mass.

- [ ] **Step 1: Failing tests:** `reset()` makes `mean()` equal `[...lab([0.56, 0.1, 78]), 1]`; one type-0 emit of mass 1 moves the mean's weight to 2 and `thick()` to `0.32`; `take(16)` returns at most 16 in order and leaves the rest; a type-1 emit leaves the mean alone.
- [ ] **Step 2:** Run `node --test tests/cauldron-tint.test.mjs`; expect FAIL (module not found).
- [ ] **Step 3:** Write `tint.ts`.
- [ ] **Step 4:** Run; expect all pass.
- [ ] **Step 5:** Commit `cauldron/src/sim/tint.ts tests/cauldron-tint.test.mjs`.

### Task 3: The flow

**Files:** Create `cauldron/src/sim/fluid.ts`; Test `tests/cauldron-fluid.test.mjs`.

**Interfaces:**
- Produces `createFluid(): Fluid` with `Fluid = { fu: Float32Array; fv: Float32Array; step(dt: number, thick: number): void; stir(ax: number, az: number, bx: number, bz: number, vx: number, vz: number, dt: number, thick: number): void; spinAt(x: number, z: number): number; sample(x: number, z: number): [number, number]; spinUp(k: number): void; clear(): void; omega: number; energy: number }`.
- Port of `stepFluid` (`:4971`), `projectFlow` (`:5018`, SOR 1.7, 18 sweeps, warm start), `stirForce` (`:5046`), `spinAt` (`:5063`), `sampleF` (`:4960`), `clearFlow` (`:5067`), the `fluid`/`edge` masks (`:4952-4958`). `spinUp(k)` is the drain's rigid whirl (`fu += z * k`, `fv -= x * k`, `:6695`).

- [ ] **Step 1: Failing tests:** after `spinUp(2.2)` and one `step(1/60, 0)`, `omega` is within 10 % of 2.2 and `spinAt(0, 0)` within 10 % of `omega`; after 600 steps of 1/60 s with no input, `energy` falls below a tenth of its start; after `stir` along a chord at speed 2 for 30 steps, `sample` at the chord's middle points along the stir; no value is NaN after 300 steps of a full-speed stir.
- [ ] **Step 2:** Run; expect FAIL.
- [ ] **Step 3:** Write `fluid.ts`.
- [ ] **Step 4:** Run; expect all pass.
- [ ] **Step 5:** Commit.

### Task 4: Drain and fill

**Files:** Create `cauldron/src/sim/drain.ts`; Test `tests/cauldron-drain.test.mjs`.

**Interfaces:**
- Produces `createDrain(): { start(): void; step(dt: number): { level: number; refill: boolean; active: boolean } }`.
- Port of `startDrain`/`stepDrain` (`:6695-6745`): down over 1.4 s to `LOW = -0.55` by smoothstep, then `refill: true` for one step, then up over 1.1 s back to 0. Outside a drain, `level` is 0 (boiling down stays out).

- [ ] **Step 1: Failing tests:** level is 0 before `start`; at 0.7 s it lies between -0.55 and 0; exactly one step reports `refill`; at 2.6 s level is 0 and `active` false.
- [ ] **Step 2–4:** Run (FAIL), write, run (PASS).
- [ ] **Step 5:** Commit.

### Task 5: The dye field on the GPU

**Files:** Create `cauldron/src/scene/dye.ts`.

**Interfaces:**
- Consumes: `Fluid` (Task 3), `createTint` (Task 2).
- Produces `createDye(renderer: WebGPURenderer): Dye` with `Dye = { dye(): Texture; aux(): Texture; vel: DataTexture; fill(): void; step(dt: number, time: number, fire: number, emits: Emit[], mean: [number, number, number, number], fluid: Fluid): void; resize(level: 0 | 1 | 2): void; probe(): Promise<{ lab: [number, number, number]; outside: number }> }`.
- Port of `DYE_INIT_FS` (`:2081`) and `DYE_FS` (`:2098`) as two passes a step: one writes the dye (weighted OKLab, a = weight), one the aux (r glitter, g fat, b skin, a freshness). Both read both of last step's textures and `vel`, a 128² RG float texture filled from the fluid each step (`dyeStep`, `:6808`). Eddies (`uEddy`) are left at none until the paddle lands. `resize` copies the old field across (`:4901`).

- [ ] **Step 1:** Write `dye.ts` and wire it into `main.ts` with `fill()` at start.
- [ ] **Step 2: Probe:** `probe()` reads back the centre texel's `rgb / a` and a texel outside the disc. Expected on both backends after `fill()`: the centre within 0.03 of `lab([0.56, 0.1, 78])` in each channel; outside equal to the mean.
- [ ] **Step 3: Probe a splash:** one type-0 emit of a red tint at the centre; after 30 steps the centre's hue has moved toward red, and outside still equals the mean.
- [ ] **Step 4:** Commit.

### Task 6: Ripples on the GPU

**Files:** Create `cauldron/src/scene/ripples.ts`.

**Interfaces:**
- Produces `createRipples(renderer: WebGPURenderer): Ripples` with `Ripples = { tex(): Texture; step(dt: number, time: number, heat: number, thick: number, imps: [number, number, number, number][], dye: Texture): void; clear(): void; probe(): Promise<{ peak: number; bad: number }> }`.
- Port of `RIP_FS` (`:2229`) and `rippleStep` (`:6817`): 256², 120 Hz, at most 6 substeps, at least 1 when impulses wait; impulses only on substep 0; `uDamp = 0.98`, shiver `3e-5 * (0.4 + heat) * bk`, boil `5e-4 * heat³ * bk` (`bk` as today).

- [ ] **Step 1:** Write `ripples.ts` and wire it in.
- [ ] **Step 2: Probe:** one impulse at the centre; peak height after 1 substep is above zero, after 2 s of steps below a tenth of that; no NaN. Both backends.
- [ ] **Step 3:** Commit.

### Task 7: Stand-in input

**Files:** Create `cauldron/src/input.ts`; Modify `cauldron/src/main.ts`.

**Interfaces:**
- Consumes: `fitCamera`'s eye (to cast a pointer ray onto the soup plane), `Fluid.stir`, `Tint.emit`, the ripple impulse list.
- Produces `createInput(canvas, view, hooks: { stir(a: [number, number], b: [number, number], v: [number, number], dt: number): void; splash(x: number, z: number): void })`.
- A drag over the soup stirs, as `stepSpoon` feeds `stirForce` (`:6267`), with the bow wave `imps` (`:6274-6275`). A click splashes a random tint from today's `KINDS` tints (a type-0 emit of mass 0.3, radius 0.12) and an impulse. Both go when the paddle and throws land in plan 3.

- [ ] **Step 1:** Write it; check in the pane that a drag moves `fluid.omega` and a click adds a queued emit.
- [ ] **Step 2:** Commit.

### Task 8: The surface and its core look

**Files:** Modify `cauldron/src/scene/soup.ts`.

**Interfaces:**
- Consumes: `Dye`, `Ripples`, `soupR`, the level.
- Produces `createSoup(dye: Dye, ripples: Ripples): { mesh: Mesh; setLevel(y: number, dip: number, funnel: number): void }`.
- A disc of 192 rings, scaled to `soupR(level)`; height `surfH` = level + dip/funnel (`dipAt`, `:2611`) + ripple height + set (`:2612`); normals from central differences, step `uRS * FE * 4 / 256`, smeared along the flow with 5 taps (`:2950-2966`).
- The core of `soupSurface`/`soupBody`/`soupGloss` (`:2937-3080`): albedo from the dye (`lab2lin(rgb / a)`), thickness `T = clamp((a - 1) * 0.3)`, density and extinction, Fresnel, the room's reflection (today's `env()`), and see-through depth: the material reads the scene's colour and depth under it and lets light die with depth as today (`dens`, `sig`).

- [ ] **Step 1:** Write it; check on both backends: no errors; still broth looks as `docs/qa/cauldron-three/pot.jpg`.
- [ ] **Step 2:** Tom judges the surface, then the tint (click splashes, drag stirs). One change at a time.
- [ ] **Step 3:** Commit after each verdict.

### Task 9: Films

**Files:** Modify `cauldron/src/scene/soup.ts` (or `soup-films.ts` if `soup.ts` passes 300 lines).

- [ ] **Step 1: Fat:** the slick flatten, the fat edge line, glassy pools, the thin rainbow film and the beads that turn with the swirl (`:2968`, `:2992`, `:3015`, `:3071-3075`, `:3087-3126`). The stand-in click splashes fat (type 1) on Shift. Tom judges.
- [ ] **Step 2: Glitter:** `glint()` from aux.r (`:2832`, `:3078`). Alt-click splashes glitter (type 2). Tom judges.
- [ ] **Step 3: Skin:** the skin ramp, its matte tint and roughness (`:2985-2999` core part, `:3056-3061`, `:3016`); skin grows with thickness as today. Tom judges.
- [ ] **Step 4:** Commit after each verdict.

### Task 10: Drain and fill, wired

**Files:** Modify `cauldron/src/main.ts`, `cauldron/src/scene/soup.ts`.

- [ ] **Step 1:** The D key (stand-in for Throw out) starts the drain: the whirl (`spinUp(2.2)`), the level down and up, `fill()` and `clear()` at the refill, the mean reset, the wall tide line (`shadeWall`, `:2808-2817`) on the pot.
- [ ] **Step 2:** Check: a drain mid-stir comes back to fresh, still broth. Tom judges.
- [ ] **Step 3:** Commit.

### Task 11: Docs, bean, review

- [ ] **Step 1:** `docs/toys/cauldron.md`, "three.js build": what plan 2 adds; the tests line.
- [ ] **Step 2:** Bean checklist.
- [ ] **Step 3:** Final whole-plan review with a fresh reviewer; fix Critical and Important; ledger the rest.
- [ ] **Step 4:** Commit.
