# Zena Wash, phase 1 (spike) Implementation Plan

Status: active · Bean: `stimming-5j4s` · Design: `docs/plans/zena-wash.md`

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A link-only page where the drone hovers at a dirty office facade and press-and-drag cuts clean stripes. There is no water yet. Tom judges the feel.

**Architecture:**
- Three pure modules with Node tests: `layout.js` (the wall and its UVs), `pilot.js` (the drone's moves) and `fan.js` (the jet footprint).
- `grime.js` holds a dirt render target and a stamp pass.
- `main.js` wires these with three.js, Zena's `airframe` and `createRotorSound`, and the shared shell.

**Tech Stack:** Plain JS ES modules, three.js 0.170 (WebGL), `node --test`.

**Spec:** `docs/plans/zena-wash.md`

## Global Constraints

- Page path `drone/zd1000/wash/`. `<meta name="robots" content="noindex">`. No `toys.json` entry, no menu tile.
- Copy the importmap word for word from `docs/standards/code.md` (the block in `drone/index.html` is the same).
- Import, never copy: `airframe` from `drone/airframe.js`, `createRotorSound` from `drone/sound.js`. Do not edit any file in `drone/` outside `drone/zd1000/`. Do not edit `washer/`.
- No flight model: never import `drone/flight.js`.
- The shell from `shared/stim.js`: `initPage`, `whenVisible`, `reduced`, `pageReady`, `pixelRatio`, `onQuality`, `audioKit`, `stage as mark`. Intro from `shared/intro.js`. `initPage({ id: 'drone', home: '../../../index.html', signal: true, bar })`; CSS links go `../../../shared/...`.
- Sound is muted by default. Idle pages do no per-frame work. Respect `prefers-reduced-motion`.
- Code comments: ASD-STE100, one fact per line, 12 words or fewer.
- Commit with `tools/commit.sh -m "Zena: Wash ... (stimming-5j4s)" -- <paths>`. Never `git add`. Touch only the files of this plan.
- QA in the in-app browser pane on the one dev server (`npm run dev`, port 8000). Never launch Playwright or Chrome.

## Review Focus

1. **The pointer leaves the facade mid-drag** (past an edge or onto the sky). The target clamps to the wall bounds and the stripe stops at the edge with no jump. Test: `pilot clamps targets to the wall` (Task 2).
2. **A fast flick across the wall.** The stamp fills the path between frames with sub-steps, so the stripe stays a line, not dots. Test: `substeps cover a fast move` (Task 3).
3. **A spray that starts and stops in one place.** The fan has no direction of travel; it keeps its last angle (horizontal at start). Test: `fan angle holds when still` (Task 3).
4. **Hidden tab or blur during a drag.** Spray stops, the rotor sound stops and the loop sleeps. Checked by hand in Task 6.
5. **Distance at its limits** (wheel past 1.2 m or 5 m). It clamps, and the footprint stays in range. Test: `pilot clamps distance` (Task 2).

---

### Task 1: The wall (`layout.js`)

**Files:**
- Create: `drone/zd1000/wash/layout.js`
- Test: `tests/zena-wash.test.mjs`

**Interfaces:**
- Produces:
  - `WALL = { w: 30, h: 30, floor: 3.6, bay: 1.5, sill: 1.2, blank: 24 }`. In metres: width, height, floor height, mullion pitch, spandrel band height, and the x where the blank concrete end bay starts.
  - The wall lies in the plane z = 0 and faces +z. x runs 0 to `w`, y runs 0 to `h`.
  - `toUV(x, y) -> [u, v]` with u = x / w and v = y / h; `toXY(u, v) -> [x, y]`.
  - `partAt(x, y) -> 'glass' | 'mullion' | 'spandrel' | 'blank'`.
    - x ≥ `blank` is `'blank'`.
    - In each floor, the band from 0 to `sill` above the floor line is `'spandrel'`.
    - Within 0.05 m of a bay line is `'mullion'`.
    - The rest is `'glass'`.
  - `rayToWall(o: [x,y,z], d: [x,y,z]) -> { x, y, u, v, t } | null`. Null when `d[2] >= 0` or the hit is outside the wall.

- [ ] **Step 1: Write the failing tests** in `tests/zena-wash.test.mjs`:
  - `toUV and toXY round-trip`: `toXY(...toUV(7.5, 12))` deep-equals `[7.5, 12]`.
  - `partAt names the parts`:
    - `partAt(0.75, 2)` is `'glass'`.
    - `partAt(0.75, 3.6 + 0.6)` is `'spandrel'`.
    - `partAt(1.5, 2)` is `'mullion'`.
    - `partAt(25, 10)` is `'blank'`.
  - `rayToWall hits and misses`:
    - `rayToWall([5, 5, 2.5], [0, 0, -1])` gives x 5, y 5, t 2.5.
    - `rayToWall([5, 5, 2.5], [0, 0, 1])` is null.
    - `rayToWall([5, 5, 2.5], [-1, 0, -0.01])` is null (it hits past the left edge).
- [ ] **Step 2: Run `node --test tests/zena-wash.test.mjs`.** Expected: FAIL, module not found.
- [ ] **Step 3: Implement `layout.js`** (no imports).
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit** `layout.js` and the test file: `Zena: Wash wall layout (stimming-5j4s)`.

### Task 2: The drone's moves (`pilot.js`)

**Files:**
- Create: `drone/zd1000/wash/pilot.js`
- Test: `tests/zena-wash.test.mjs`

**Interfaces:**
- Consumes: `WALL` from Task 1.
- Produces `createPilot({ still = false } = {})`, which returns:
  - `aim(x, y)`: sets the target on the wall, clamped to x in [0.6, `w` − 0.6] and y in [1.5, `h` − 1].
  - `nudge(dx, dy)`: moves the target by metres.
  - `setDist(m)`: clamped to [1.2, 5]. Default 2.5.
  - `kick()`: the jet's start. The drone moves back 0.12 m and springs back in.
  - `step(dt, t, spraying) -> pose`, with `pose = { x, y, z, roll, pitch, speed }`.
- Motion values:
  - A critically damped spring per axis (ω = 4) toward the target, with speed capped at 2.5 m/s.
  - z = distance plus the kick offset.
  - Bob: y + 0.04 sin(2π · 0.35 t).
  - Shake while `spraying`: ±0.01 m.
  - Tilt into the move: roll = −vx · 0.08 and pitch = vy · 0.08, each capped at ±0.2 rad.
  - `still: true` (reduced motion) sets bob and shake to 0.

- [ ] **Step 1: Write the failing tests:**
  - `pilot reaches its target`: aim (10, 10) from the start (15, 15); after 300 steps of dt 1/60, |x − 10| and |y − 10| are under 0.01, with `still: true`.
  - `pilot caps its speed`: aim far away; on every step `pose.speed` ≤ 2.5 + 1e-6.
  - `pilot clamps targets to the wall`: `aim(-5, 99)`, then settle; x = 0.6 and y = 29.
  - `pilot clamps distance`: `setDist(0.2)`, settle, z = 1.2; `setDist(9)`, settle, z = 5.
  - `kick pushes back and returns`: z peaks above 2.5 + 0.05 within 0.3 s, then is back within 0.01 of 2.5 after 2 s.
- [ ] **Step 2: Run the tests.** Expected: the new ones FAIL.
- [ ] **Step 3: Implement `pilot.js`.** Start at the wall centre (15, 15). Integrate the spring with the cap applied to velocity.
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit:** `Zena: Wash pilot moves (stimming-5j4s)`.

### Task 3: The jet footprint (`fan.js`)

**Files:**
- Create: `drone/zd1000/wash/fan.js`
- Test: `tests/zena-wash.test.mjs`

**Interfaces:**
- Produces:
  - `footprint(dist) -> { half, sig, rate }`, in metres:
    - half = 0.12 · dist (fan half-length)
    - sig = 0.015 · dist (across width)
    - rate = min(1500, 300 · sqrt(0.09 / half)) (film removed per second, as the washer's formula)
  - `fanAngle(prev, dx, dy) -> angle`. The fan lies across the travel: the travel angle + π/2, taken mod π (a line has no head). When |(dx, dy)| < 1e-4 it returns `prev`. The start angle is 0 (horizontal).
  - `substeps(a: [u,v], b: [u,v], sigUV) -> [u,v][]`. Points from a to b, spaced at most `sigUV` apart, with at least 1 and at most 40. b is included; a is left out.

- [ ] **Step 1: Write the failing tests:**
  - `footprint widens and weakens with distance`: at 1.2 vs 5, `half` grows and `rate` falls; the rate is never above 1500.
  - `fan lies across travel`: `fanAngle(0, 1, 0)` ≈ π/2; `fanAngle(0, 0, 1)` ≈ 0 (mod π).
  - `fan angle holds when still`: `fanAngle(1.1, 0, 0)` is 1.1.
  - `substeps cover a fast move`: from [0, 0] to [0.1, 0] with sigUV 0.005, the gap between neighbours is ≤ 0.005; the count is capped at 40 for [0, 0] to [1, 0].
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement `fan.js`.**
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit:** `Zena: Wash jet footprint (stimming-5j4s)`.

### Task 4: The page, the facade and the drone

**Files:**
- Create: `drone/zd1000/wash/index.html`, `drone/zd1000/wash/main.js`, `drone/zd1000/wash/facade.js`

**Interfaces:**
- Consumes: `WALL`, `partAt` (Task 1); `createPilot` (Task 2); `airframe` from `../../airframe.js`.
- Produces:
  - `createFacade(renderer) -> { mesh, material, dispose }`. The material is a `MeshPhysicalMaterial` with an `onBeforeCompile` patch that reads a dirt texture through `material.userData.uDirt` (a `{ value: Texture }` uniform). Task 5 fills that uniform.
  - `main.js` owns `wake()` and the loop.

- [ ] **Step 1: `index.html`.**
  - Model it on `drone/index.html` (head, intro block, stage), with the paths changed to `../../../shared/` and the title "ZenaDrone 1000: Wash".
  - Keep the `noindex` meta. Leave out the share block and the stick rings.
  - The stage aria-label is: "A drone cleans an office facade. Press and drag on the wall to spray."
- [ ] **Step 2: `facade.js`.**
  - One plane, `WALL.w` by `WALL.h`, at z = 0.
  - A baked 2048 × 2048 canvas albedo and roughness from `partAt`:
    - glass: dark blue-grey, roughness 0.05
    - mullion: aluminium, metalness 1, roughness 0.3
    - spandrel and blank: warm concrete, roughness 0.85
  - Glass reflects the sky env (as Zena's `skyMesh` env). No rooms yet.
- [ ] **Step 3: `main.js`.**
  - Renderer: ACES tone mapping, exposure 1.15, shadows on.
  - Light: a sky dome and a low afternoon sun from the left, about 25° up, so it rakes across the wall.
  - Pavement: a plane at y = 0.
  - Drone: `airframe({ livery: 'indigo', tone: 'b', det: 2 })`, yawed to face the wall. The pose from `pilot.step` sets its position and roll and pitch each frame.
  - Props: spin at a hover rate. Use the blur rule from Zena's `look()` (`drone/main.js:711-719`) at a fixed 70 rps.
  - Chase camera: 6 m back and 2 m to the side, looking at the point on the wall in front of the drone, with exponential lag (k = 3).
  - The loop sleeps after 30 s with no input and no regrow. `whenVisible` stops it.
- [ ] **Step 4: Check in the browser pane** at `http://localhost:8000/drone/zd1000/wash/?dev`: the drone hovers at the facade and bobs; the console is clean; `node --check drone/zd1000/wash/main.js` passes.
- [ ] **Step 5: Commit** the three files: `Zena: Wash page, facade and drone (stimming-5j4s)`.

### Task 5: Dirt and the stamp (`grime.js`)

**Files:**
- Create: `drone/zd1000/wash/grime.js`
- Modify: `drone/zd1000/wash/main.js`, `drone/zd1000/wash/facade.js` (the dirt read in the patch)

**Interfaces:**
- Consumes: `footprint`, `fanAngle`, `substeps` (Task 3); `toUV` (Task 1); `material.userData.uDirt` (Task 4).
- Produces `createGrime(renderer, { size = 2048 }) -> { texture, stamp(uvA, uvB, angle, fp, dt), regrow(), update(dt) -> busy, dispose }`.
  - It uses a ping-pong pair of `HalfFloatType` RGBA targets. R holds film (0 clean, 1 dirty) and G holds crust. Phase 1 uses only R; G is set aside for phase 4.
  - Initial dirt:
    - a base film of 0.55
    - vertical soot streaks under each sill, which fade over 2 m (from `partAt`)
    - +0.25 near the ground over the lowest 3 m
  - The stamp pass runs a full-screen quad, scissored to the swept box. For each substep point, the fan footprint is a capsule of half-length `half`, gaussian across with `sig`, at `angle`, in UV units (÷ `WALL.w`). It lowers R by `rate · dt / n`.
  - `regrow()` eases R back to the initial dirt over 2.4 s. `update` returns true while regrowing.
  - The facade patch mixes a grime colour (warm grey-brown, a little darker on glass) over the albedo by R, and raises roughness by R on glass.
  - Dev `?dev&clean` starts with R = 0.

- [ ] **Step 1: Write `grime.js`** and wire the patch.
- [ ] **Step 2: Temporary check.** In main.js, a key `T` stamps a 3 m horizontal line through the wall centre. Check in the pane that a clean stripe shows on glass and on concrete. Remove the key after the check.
- [ ] **Step 3: Commit:** `Zena: Wash dirt and stamp (stimming-5j4s)`.

### Task 6: Controls, the jet line, sound, and Tom's look

**Files:**
- Modify: `drone/zd1000/wash/main.js`, `drone/zd1000/wash/index.html`
- Create: `drone/zd1000/wash/input.js`
- Modify: `.beans/stimming-5j4s--zena-power-washing-part.md` (checklist)

**Interfaces:**
- Consumes: everything above; `createRotorSound(kit, 8)` and its `update({ rps, load, dist, pan, closing, onboard: false, near }, dt, t)` from `drone/sound.js`.
- Produces `createInput(canvas, camera, on: { aim(x,y), nudge(dx,dy), dist(dm), spray(bool), wake() }) -> { read(dt), releaseAll(), busy() }`.

- [ ] **Step 1: `input.js`.**
  - Left press and drag: raycast the pointer through the camera to `rayToWall`, then `aim` and `spray(true)`. Release: `spray(false)`.
  - Right drag, or a two-finger drag: `aim` with no spray.
  - WASD and arrows: `nudge` at 2 m/s. Space: spray. Q and E, wheel, pinch: `dist` in steps of 0.25 m.
  - Gamepad: left stick nudges, right trigger (> 0.3) sprays, bumpers step the distance.
  - `releaseAll` on blur and on a hidden tab.
- [ ] **Step 2: The jet in main.js.**
  - While spraying, raycast from the nozzle (0.25 m under the airframe centre, aimed at −z) to the wall. Pass the previous and current hit UVs to `grime.stamp` with `fanAngle` and `footprint(pose.z)`.
  - The look is a placeholder: a thin additive white fan quad from the nozzle to the hit, `half` wide at the wall. The real jet comes in phase 3.
  - `pilot.kick()` fires when the spray starts.
- [ ] **Step 3: The Bar.**
  - `actions: [Reset (R) -> grime.regrow()]`, `quality: true`.
  - Keys `[['drag', 'spray'], ['right-drag', 'move'], ['scroll', 'distance']]` (touch: `[['drag', 'spray'], ['two-finger drag', 'move']]`).
  - Rotor sound through `audioKit({ gain: .6 })` and `createRotorSound`, muted by default by the shell.
- [ ] **Step 4: QA in the pane**, at 1280 × 800, 375 × 812 and 812 × 375:
  - A press-drag leaves a stripe, and a flick leaves a continuous line.
  - Dragging off the wall stops at the edge.
  - Wheel at both limits.
  - Hidden tab and blur stop the spray and the sound.
  - Reduced motion: no bob and no shake.
  - The loop sleeps after 30 s.
  - Clean console. `npm test` passes.
- [ ] **Step 5: Update the `stimming-5j4s` checklist** ("Facade and office rooms" stays open for the rooms; add "- [x] Phase 1 spike built"). Commit: `Zena: Wash controls, jet line and sound; phase 1 spike (stimming-5j4s)`.
- [ ] **Step 6: Tom looks.** Open `http://localhost:8000/drone/zd1000/wash/?dev` in the pane and send a screenshot. Phase 2 (water) is planned after his verdict.
