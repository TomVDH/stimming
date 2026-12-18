# Zena Wash, phase 2 (water) Implementation Plan

Status: active · Bean: `stimming-5j4s` · Design: `docs/plans/zena-wash.md` · Phase 1: `docs/plans/zena-wash-p1.md` (Tom, 2026-12-18: "looks good for a spike")

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dirt flushes down the facade as muddy water. It pools on the window ledges, pours off at the mullions, runs in rivulets, and leaves faint streaks where it dries. Wet glass and concrete shine, then dry back.

**Architecture:**
- A water map over the whole facade (R depth, G mud, B wetness, A foam) runs Pressure washer's `WATER_FS`, turned for a wall:
  - Gravity pulls down the wall.
  - Ledges catch the water and send it to the nearest mullion.
  - Glass sheds water; concrete drinks it.
- CPU rivulet heads draw into the map.
- A deposit pass leaves mud streaks in the dirt map, so washing goes best from the top down, as in real life.
- The facade material reads the water map.

**Tech Stack:** Plain JS, three.js 0.170 ShaderMaterial passes, `node --test`.

**Spec:** `docs/plans/zena-wash.md`

## Global Constraints

- All of phase 1's Global Constraints hold.
- The water and mud shaders are a port of Pressure washer's `WATER_FS` and `RIV_*` (`washer/index.html:2677`, `:3038`, `:4638`). Read them; never import or edit `washer/`.
- Water map size: 2048 on High quality, 1024 on Standard, 512 on touch devices.
- Water lasts: the loop stays awake for 25 s after the last spray (`WATER_S`), then may sleep.

## Review Focus

1. **Water reaches the pavement** (y < 0): it leaves the map with no edge build-up. Test: `rivulet dies at the ground` (Task 2).
2. **A ledge at the blank bay:** x ≥ `WALL.blank` has no ledges, so water runs straight down. Test: `blank bay has no ledge` (Task 1).
3. **Rivulet count under a long spray:** capped at 40, with no unbounded growth. Test: `rivulets cap at 40` (Task 2).
4. **The loop asleep while water stands:** after 25 s it sleeps, and drying resumes on wake with no jump. The dt cap of 0.05 handles this. Checked by hand.
5. **Reset while wet:** regrow restores the dirt and also clears the water (`water.clear()`). Checked by hand.

---

### Task 1: Ledges and drips (`layout.js`)

**Files:**
- Modify: `drone/zd1000/wash/layout.js`
- Test: `tests/zena-wash.test.mjs`

**Interfaces:**
- Produces:
  - `ledgeBelow(x, y) -> number | null`: the y of the first window ledge (a sill line, `k * floor + sill`) at or below y. Null at x ≥ `WALL.blank` or below the first ledge.
  - `nearestDrip(x) -> number`: the nearest mullion line (a multiple of `WALL.bay`).
  - `PART_GLSL`: a GLSL string with `wallPart(vec2 p)` (0 glass, 1 mullion, 2 spandrel, 3 blank, matching `partAt`) and `ledgeDist(vec2 p)` (metres above the ledge below, or 99 when there is none). The numbers come from `WALL`.

- [ ] **Step 1: Write the failing tests:**
  - `ledge below a window`: `ledgeBelow(0.75, 3.0)` is 1.2; `ledgeBelow(0.75, 5.0)` is 4.8.
  - `blank bay has no ledge`: `ledgeBelow(25, 10)` is null.
  - `nearestDrip`: `nearestDrip(0.7)` is 0; `nearestDrip(0.8)` is 1.5.
  - `PART_GLSL carries the wall numbers`: it contains `WALL.floor` and `WALL.bay` as GLSL floats ("3.6", "1.5").
- [ ] **Step 2: Run `node --test tests/zena-wash.test.mjs`.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit:** `Zena: Wash ledges and drips (stimming-5j4s)`.

### Task 2: Rivulet heads (`rivulets.js`)

**Files:**
- Create: `drone/zd1000/wash/rivulets.js`
- Test: `tests/zena-wash.test.mjs`

**Interfaces:**
- Consumes: `ledgeBelow`, `nearestDrip` (Task 1).
- Produces `createRivulets({ max = 40, rnd = Math.random })`, which returns:
  - `spawn(x, y, mud)`
  - `step(dt)`
  - `heads`: an array of `{ x, y, vol, mud, held }`
- Motion values:
  - Down speed `0.5 + 0.7 * min(1, vol)` m/s.
  - Sideways wander ±0.05 m/s.
  - Volume falls 0.25 a second.
  - A head that reaches its ledge is `held`: it moves along the ledge at 0.4 m/s to `nearestDrip`, then drops 0.02 m below the ledge and runs on.
  - A head dies at y < 0 or vol ≤ 0.

- [ ] **Step 1: Write the failing tests** (with a seeded `rnd`):
  - `rivulet runs down`: spawn at (0.75, 2.5) on glass above the ledge at 1.2; after 0.5 s, y is below 2.5.
  - `rivulet holds at a ledge, then pours at a mullion`: spawn at (0.6, 1.5); step until it leaves the ledge; its x is within 0.05 of 0 or 1.5 when its y first goes below 1.2.
  - `rivulet dies at the ground`: spawn at (25, 0.5) with vol 1; after 3 s, `heads` is empty.
  - `rivulets cap at 40`: 100 spawns, then the length is 40.
- [ ] **Step 2: Run the tests.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the tests.** Expected: PASS.
- [ ] **Step 5: Commit:** `Zena: Wash rivulet heads (stimming-5j4s)`.

### Task 3: The water map (`water.js`)

**Files:**
- Create: `drone/zd1000/wash/water.js`
- Modify: `drone/zd1000/wash/grime.js` (export `FAN_GLSL`, the footprint sum the stamp uses, so water and stamp share one footprint)

**Interfaces:**
- Consumes: `PART_GLSL` (Task 1); `createRivulets` (Task 2); `grime.texture` (phase 1).
- Produces `createWater(renderer, { size, dirt })`, which returns:
  - `texture`
  - `step(dt, t, stroke)`, where `stroke` is `{ pts, angle, fp } | null` (as passed to `grime.stamp`)
  - `clear()`
  - `dispose()`
- The water pass, `WATER_FS` turned for a wall (half-float ping-pong, the same pass helper as `grime.js`):
  - Flow: `v = vec2(0, -1.2) * deep * shed`. `shed` is 1 on glass, 0.55 on concrete, 0.8 on mullions.
  - Ledges: where `ledgeDist < 0.03`, vertical flow stops and flow runs at 0.4 m/s toward the nearest mullion line.
  - Meander noise, a neighbour blur, and outflow at the map's edges, all as in the washer.
  - The jet: `e` is the `FAN_GLSL` sum over the stroke points. It adds depth `e * 140 * dt`, mud `dirt.r * (1 - exp(-rate * e * dt))`, and foam `e * 18 * dt`. Wetness is 1 where `e > 0.006`.
  - Drink and dry: concrete drinks at 0.22 and glass at 0.02, plus evaporation 0.3. Wetness dries at 0.22 a second on glass and 0.12 on concrete, and stays at 1 under standing water.
  - Rivulets: draw each head as an additive point into the map (R += vol, G += vol · mud), sized 0.02 m to 0.04 m, after the water pass.

- [ ] **Step 1: Export `FAN_GLSL` from `grime.js`** and make `STAMP_FS` use it. Run `node --check`; the phase 1 stamp is unchanged.
- [ ] **Step 2: Write `water.js`.** Run `node --check`.
- [ ] **Step 3: Commit:** `Zena: Wash water map (stimming-5j4s)`.

### Task 4: Mud streaks and the wet look

**Files:**
- Modify: `drone/zd1000/wash/grime.js` (`deposit(waterTexture, dt)`), `drone/zd1000/wash/facade.js`

**Interfaces:**
- Produces:
  - `grime.deposit(waterTex, dt)`: dirt R += 0.35 · `w.g` · dt where `w.r < 0.05` (thin muddy water leaves its silt), with R capped at 1.
  - `facade.material.userData.uWater` (`{ value: Texture }`) and `uTime`.
- The facade patch:
  - `film = smoothstep(0.03, 0.25, w.r)` and `wet = max(w.b, film)`.
  - Wet concrete darkens to 0.6 of its albedo.
  - Wet roughness is `min(rough, 0.12)` on glass and `min(rough, 0.3)` on concrete.
  - Mud tint over albedo by `1 - exp(-2.6 · w.g)` where there is film. The mud colour is the grime colour, a little warmer.
  - Foam: white by `smoothstep(0.2, 0.8, w.a)`.
  - Running water: a normal wobble from noise scrolled down at 0.8 m/s, scaled by `film`. Reduced motion keeps it still.

- [ ] **Step 1: Implement both.** Run `node --check`.
- [ ] **Step 2: Commit:** `Zena: Wash mud streaks and wet look (stimming-5j4s)`.

### Task 5: Wiring, sleep and Tom's look

**Files:**
- Modify: `drone/zd1000/wash/main.js`, `.beans/stimming-5j4s--zena-power-washing-part.md`

- [ ] **Step 1: Wiring.**
  - `spray()` builds one `stroke` per frame and passes it to `water.step` (first, so it reads the dirt before the stamp), then `grime.stamp`, then `grime.deposit(water.texture, dt)`.
  - With no spray, `water.step(dt, t, null)` runs while `t - lastSpray < WATER_S`.
  - Rivulets spawn under the jet at `dt * (5 + 12 * dirtUnderJet)` a second. `dirtUnderJet` is estimated as 0.6; there is no readback.
  - Reset calls `water.clear()`.
  - The size follows quality (`quality()`, `onQuality` rebuilds the water map) and touch.
- [ ] **Step 2: Run `node --test tests/zena-wash.test.mjs`, then `npm test`.** Expected: the new tests pass. The 3 failures recorded in phase 1 are the only ones.
- [ ] **Step 3: Update the bean checklist** ("- [x] Grime, wet and dry on the facade (phase 2)"). Commit: `Zena: Wash water wired; phase 2 (stimming-5j4s)`.
- [ ] **Step 4: Tom looks** at `http://localhost:8000/drone/zd1000/wash/?dev` in his browser pane.
