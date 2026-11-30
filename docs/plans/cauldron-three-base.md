# Soup cauldron on three.js, plan 1: stills and base

Status: done 2026-11-29 (the timed Windows check with the fire moves to plan 2) · Bean: `stimming-n4iu`

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. One session builds this, task by task, in the shared checkout on `main`. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Capture reference stills of today's cauldron, then stand up the new three.js cauldron at `cauldron/next.html` with the room, the pot, a still soup and the fire, and prove it loads on Windows.

**Architecture:** A TypeScript toy in `cauldron/src/`, bundled by `tools/build.mjs` to `cauldron/dist/main.js`. `WebGPURenderer` from three.js 0.186.1, with WebGL2 as its own fallback. Pure maths (camera fit, pot measures) lives in plain modules with node tests; everything else is checked in the in-app pane.

**Tech Stack:** three.js 0.186.1 WebGPU build and TSL, TypeScript 6, esbuild, `node --test`.

**Spec:** `docs/plans/cauldron-three.md` (approved by Tom, 2026-11-29). Later phases (soup effects, bodies and paddle, ingredients, pieces, sound, swap) get their own plans.

## Global Constraints

- three.js 0.186.1 only. The importmap is copied word for word from `cauldron/index.html` (the block after `<script type="importmap">`).
- No new library. Bare imports stay external; esbuild already marks `three` and `three/*` external.
- Every GPU system runs as render-target passes, not compute, so `?gl` (forced WebGL2) looks the same as WebGPU.
- Touch only `cauldron/`, `docs/toys/cauldron.md`, `docs/plans/cauldron-three*.md`, `docs/qa/cauldron-three/`, `tests/cauldron-*.test.mjs` and the beans.
- `cauldron/index.html` stays the live toy. Only Task 1 edits it.
- Commit only through `tools/commit.sh` with explicit paths; push after each verified task (Tom, 2026-11-17).
- No Playwright, no Chrome, no own servers: check in the in-app pane on Tom's dev server at <http://localhost:8000/>.
- Sound: none in this plan. Reduced motion: the camera sway is off; the fire still burns. Hidden page: no per-frame work (`whenVisible`).
- Code comments: ASD-STE100, double density, no em dashes (`.claude/rules/adjudant-code.md`).
- Each look is one change Tom judges against its still before the next.

## Review Focus

1. A browser with no WebGPU (Firefox, older Safari): the page renders the same scene on WebGL2. Task 4 adds the `?gl` check.
2. A hidden tab: the loop stops and the GPU idles. Task 4 checks `renderer.info.render.frame` stays put while hidden.
3. A phone in portrait (390 × 844) and a wide desktop (1920 × 1080): the pot frames as today. Task 3 tests the fit against today's numbers.
4. A cold shader cache on Windows: the shell shows at once and the first frame comes within 3 s, with no frozen page. Tasks 4 and 6 use `compileAsync` before the first frame.
5. Reduced motion switched on while open: the camera sway stops at once. Task 4 wires `onReducedChange`.

---

### Task 1: Reference stills of today's cauldron

**Files:**
- Modify: `cauldron/index.html` (the `BAKE_FS` uniforms and the `?bake` block near the end)
- Create: `docs/qa/cauldron-three/raw-1.jpg` to `raw-4.jpg`, `cooked-1.jpg` to `cooked-4.jpg`, `pot.jpg`
- Create: the bean

**Interfaces:**
- Produces: two contact sheets, one tile per `KINDS` entry (ingredients and pieces), raw and cooked, labelled with the kind's id; one still of the empty pot. Later plans judge each model against its tile.

- [ ] **Step 1: Create the bean**

```bash
beans create "Soup cauldron on three.js" -t feature -s in-progress -d "Rebuild per docs/plans/cauldron-three.md. Plan 1: docs/plans/cauldron-three-base.md."
```

Add the plan's tasks to it as a checklist.

- [ ] **Step 2: Add a cook uniform to `BAKE_FS`**

`uniform float uCook;` passed to `sdKind` as `0.012 * uCook` (keep the seed's `0.0072` when `uCook == 0`) and to `thingLook` as `cook`. The `?bake` strips set `uCook` to 0, so they do not change.

- [ ] **Step 3: Add `?stills=raw` and `?stills=cooked`**

In the `?bake` block, a `stills` mode draws one 192 px tile per `KINDS` entry at `uAng = 0.6`, eight across (`&cols=4` for four), the id under each tile in the page font, onto one canvas on a `#3c3228` ground. Cooked tiles frame 1.4 times the bound. It shows the canvas in a scrolling layer over the page and also tries a PNG download named `stills-<mode>.png`.

- [ ] **Step 4: Capture**

Open `http://localhost:8000/cauldron/?stills=raw`, then `?stills=cooked`. Move each download from `~/Downloads` into `docs/qa/cauldron-three/`. If the pane blocks downloads, take a full-size screenshot of the canvas and copy the saved image file instead. Also capture the opening pot: `http://localhost:8000/cauldron/`, saved as `pot.jpg`.
Expected: every kind present on both sheets, none blank or clipped.

- [ ] **Step 5: Commit**

```bash
tools/commit.sh -m "Soup cauldron: reference stills of every kind, raw and cooked, for the three.js rebuild (<bean-id>)" -- cauldron/index.html docs/qa/cauldron-three/ docs/plans/cauldron-three.md docs/plans/cauldron-three-base.md .beans/<bean-file>
```

### Task 2: The TypeScript toy and its page

**Files:**
- Create: `cauldron/tsconfig.json` (as `railgun/tsconfig.json`)
- Create: `cauldron/src/main.ts`
- Create: `cauldron/next.html`

**Interfaces:**
- Produces: `cauldron/dist/main.js`, built by `npm run build` and by Tom's `npm run dev`; a page with `<canvas id="view">` inside `.stage`.

- [ ] **Step 1: Write `next.html`**

`noindex`; head as `cauldron/index.html` (stylesheets, importmap word for word), without the share block and the intro. Body: the shell header and a `.stage` holding `<canvas id="view">`. It loads `./dist/main.js` as a module.

- [ ] **Step 2: Write `main.ts`**

`initPage({ id: 'cauldron' })` from `../../shared/stim.js`; logs nothing; draws nothing yet.

- [ ] **Step 3: Build and check**

Run: `npm run build && npm run check`
Expected: `cauldron/dist/main.js` exists; `ok   cauldron/tsconfig.json`.

- [ ] **Step 4: Open it**

Pane: `http://localhost:8000/cauldron/next.html`. Expected: the shell header, an empty stage, no console errors.

- [ ] **Step 5: Commit** `cauldron/tsconfig.json cauldron/src/main.ts cauldron/next.html` with message `Soup cauldron: the three.js build starts at next.html (<bean-id>)`.

### Task 3: Stage maths

**Files:**
- Create: `cauldron/src/scene/stage.ts`
- Test: `tests/cauldron-stage.test.mjs`

**Interfaces:**
- Produces:
  - `POT = { BCY: -0.48, RO: [1.154, 1.181, 1.154], RI: [1.104, 1.131, 1.104], RY: 0.13, RR: 1.01, RT: 0.08, GROUND: -2.36, LEG_R: 0.075 }`
  - `legEnds(i: 0 | 1 | 2): { a: Vec3; b: Vec3 }`: angle `0.5236 + i * 2.0944`, `a = dir * 0.72 + (0, -1.3, 0)`, `b = dir * 0.97 + (0, GROUND + 0.04, 0)`
  - `soupR(y: number): number`: `RI[0] * sqrt(max(0.01, 1 - ((y - BCY) / RI[1])²))`
  - `bellyR(y: number): number`: the same with `RO`
  - `fitCamera(w: number, h: number, el = 50): { focal: number; ppx: number; ppy: number; pos: Vec3; fwd: Vec3; right: Vec3; up: Vec3 }`: a port of `fit()` and `aimCam()` in `cauldron/index.html`, with `DIST = 9`, `TGT = (0, -0.62, 0)`
  - `type Vec3 = [number, number, number]`

- [ ] **Step 1: Write the failing test**

```js
import { fitCamera, soupR, legEnds, POT } from '../cauldron/src/scene/stage.ts';
const near = (a, b, e = 1e-2) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);
test('fit matches today', () => {
  for (const [w, h, f, x, y] of [[1280, 720, 2494.402, 640, 412.165], [390, 844, 1391.509, 195, 459.73],
    [1920, 1080, 3741.603, 960, 618.247], [800, 800, 2501.419, 400, 442.782]]) {
    const c = fitCamera(w, h); near(c.focal, f); near(c.ppx, x); near(c.ppy, y);
  }
});
test('soup radius at rest', () => near(soupR(0), 1.104 * Math.sqrt(1 - (0.48 / 1.131) ** 2), 1e-9));
test('legs reach the ground', () => near(legEnds(1).b[1], POT.GROUND + 0.04, 1e-9));
```

The fit numbers come from today's `fit()`, run in node on 2026-11-29.

- [ ] **Step 2: Run it.** `node --test tests/cauldron-stage.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Write `stage.ts`** with the interfaces above.
- [ ] **Step 4: Run it.** Expected: 3 pass.
- [ ] **Step 5: Commit** `cauldron/src/scene/stage.ts tests/cauldron-stage.test.mjs`.

### Task 4: Renderer, camera and the loop

**Files:**
- Create: `cauldron/src/view.ts`
- Modify: `cauldron/src/main.ts`

**Interfaces:**
- Consumes: `fitCamera`, `POT` from Task 3.
- Produces: `createView(canvas: HTMLCanvasElement): Promise<View>` with `View = { renderer: WebGPURenderer; scene: Scene; camera: PerspectiveCamera; resize(): void; frame(dt: number): void; onFrame(fn: (dt: number) => void): void }`.

- [ ] **Step 1: Write `view.ts`**

- `new WebGPURenderer({ canvas, antialias: true, forceWebGL: location.search.includes('gl') })`, `await renderer.init()`.
- Pixel ratio from the site quality (`onQuality` in `shared/stim.js`).
- The camera follows `fitCamera`: `fov = 2 * atan(h / 2 / focal)` in degrees, and `setViewOffset` shifts the centre to `(ppx, ppy)`. `position`, `up` and `lookAt(TGT)` come from the same result.
- The look sway: pointer to `yaw = x * 0.07`, `pitch = -y * 0.04`, eased with `1 - exp(-dt * 3)`; zero under reduced motion (`reduced()`, `onReducedChange`).
- The loop runs only while visible (`whenVisible`); `renderer.compileAsync(scene, camera)` before the first frame.

- [ ] **Step 2: Wire it in `main.ts`** with an empty scene on `oklch(0.13 0.014 265)`.

- [ ] **Step 3: Check in the pane**

Open `next.html`, then `next.html?gl`. Expected: no console errors on either; `renderer.backend.isWebGPUBackend` is true, then false (read with `javascript_tool`). Switch tabs and back: `renderer.info.render.frame` does not grow while hidden.

- [ ] **Step 4: Commit** `cauldron/src/view.ts cauldron/src/main.ts`.

### Task 5: The room, the pot and a still soup

**Files:**
- Create: `cauldron/src/scene/pot.ts`, `cauldron/src/scene/room.ts`, `cauldron/src/scene/soup.ts`
- Modify: `cauldron/src/main.ts`

**Interfaces:**
- Consumes: `POT`, `legEnds`, `bellyR`, `soupR` from Task 3; `View` from Task 4.
- Produces:
  - `createPot(): Group`: belly and inner wall as `LatheGeometry` from `bellyR` and the `RI` ellipsoid, up to the rim; the rim a torus (`RR`, `RT`) at `RY`; three capsule legs of radius `LEG_R` from `legEnds`. Cast iron in a `MeshStandardNodeMaterial`.
  - `createRoom(): Group`: the floor at `GROUND`, the fire's warm light from below the pot, a soft cool upper light, faint haze.
  - `createSoup(): Mesh`: a disc at y = 0, radius `soupR(0)`, colour `oklch(0.56 0.1 78)` (today's `BROTH`), wet and dark below.

- [ ] **Step 1: Write the three modules and add them to the scene.**
- [ ] **Step 2: Check against `docs/qa/cauldron-three/pot.jpg`**

Pane: `next.html` and `next.html?gl` at the same size. Expected: rim, belly and legs line up with the still; no console errors.

- [ ] **Step 3: Tom judges the pot.** One change at a time until he says good.
- [ ] **Step 4: Commit** the three modules and `main.ts`.

### Task 6: Windows check, base

- [ ] **Step 1: Push**, then ask Tom to open `https://tomvdh.github.io/stimming/cauldron/next.html` on his Windows machine with a cold cache, in Edge and in Chrome.
- [ ] **Step 2: Record the result.** A pass is the shell at once and the first frame within 3 s, with no stall. Add a row to `docs/toys/cauldron.md`, "Windows compile", with the browser, GPU and time.

### Task 7: The fire

**Files:**
- Create: `cauldron/src/scene/fire.ts`, `cauldron/src/scene/fire-solver.ts`
- Modify: `cauldron/src/main.ts`, `cauldron/src/scene/room.ts` (its light follows the fire)

**Interfaces:**
- Consumes: `View`, `POT`.
- Produces: `createFire(view: View): { mesh: Object3D; setHeat(h: number): void; step(dt: number): void; light(): Color }`.

- [ ] **Step 1: Port the solver**

Port today's small-grid fire (`CURL_FS`, `VEL_FS`, `DIV_FS`, `JAC_FS`, `PROJ_FS`, `FDYE_FS` and the `SOLID_SHAPE` mask) into TSL full-screen passes on `RenderTarget`s, with the same grid, steps and constants. The solid mask holds the belly and legs from `POT` and `legEnds`.

- [ ] **Step 2: Port the flame volume**

Port the march of the fire volume from the "GLSL: the fire" block in `cauldron/index.html` into a node material on a box round the coals, under the pot. The light it gives sets the room's warm light (Task 5).

- [ ] **Step 3: Check against today's toy**

Pane: `cauldron/` and `cauldron/next.html` side by side at heat 0.5, then `next.html?gl`. Expected: the same flame shape, colour and motion; no console errors; the loop still stops when hidden.

- [ ] **Step 4: Tom judges the fire.** One change at a time.
- [ ] **Step 5: Commit** the fire modules, `room.ts` and `main.ts`.

### Task 8: Windows check, fire, and docs

- [ ] **Step 1: Push**; Tom repeats the Task 6 check.
- [ ] **Step 2: Docs:** `docs/toys/cauldron.md` gets a "three.js build" section: where it lives, what plan 1 covers, the Windows times. Fix any doc line this plan made false.
- [ ] **Step 3: Bean:** tick the tasks; leave it in progress for plan 2.
- [ ] **Step 4: Commit** the doc and the bean.
