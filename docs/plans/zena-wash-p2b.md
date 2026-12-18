# Zena Wash, phase 2b (detail and the washer's water look) Implementation Plan

Status: active · Bean: `stimming-5j4s` · Design: `docs/plans/zena-wash.md` · Follows: `docs/plans/zena-wash-p2.md`

Tom, 2026-12-18: "no we want higher detail -- now lets focus on getting the water flow and shimmer effect from the proper toy as much as possible". This reverses the p2 ruling (one map for the whole wall) back to the design: a high-detail patch round the drone.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** At the drone, dirt and water have the washer's detail: about 5 mm dirt texels, and about 1 cm water texels (5 mm on High). The water's shading is the washer's `SHADE_FS` water terms, ported as closely as three.js allows.

**Architecture:**
- A 10 m by 10 m patch follows the drone. It is re-centred, snapped to whole texels of the full maps, when the drone is more than 2 m from its centre.
- The patch holds high-detail dirt (2048) and water (1024; 2048 on High).
- The whole-wall maps from phase 2 stay as the store and run on outside the patch:
  - Each frame the patch writes back into them.
  - When the patch moves, the new patch reads from the old patch where they overlap, and from the full maps elsewhere.
- Untouched dirt stays crisp in a new patch: it is the procedural `initDirt` at high detail, scaled by the full map's ratio to the low `initDirt`.
- The facade shader reads the patch inside it and the full maps outside, blended over the last 0.5 m.

**Tech Stack:** As phase 2.

## Global Constraints

- All phase 1 and phase 2 constraints hold.
- Port the washer's terms (`washer/index.html` `SHADE_FS` 2810 to 3010, `WATER_FS` 2677 to 2748). Keep its numbers. Its `p` is metres on the floor; ours is metres on the wall, with gravity at −y.

## Review Focus

1. **Patch move during a spray:** no visible seam or jump in dirt or water when the patch re-centres. Test: `patch recentres with hysteresis and snaps to texels` (Task 1).
2. **Untouched dirt in a new patch** matches the full map's look, with no brighter or blurrier square. Checked by hand.
3. **Water leaving the patch bottom** keeps running in the full map down to the pavement. Checked by hand.
4. **The patch at the wall's edges:** it may hang off the wall, and the clamp keeps reads inside [0, 1]. Test: `patch maps wall to uv and back` (Task 1).
5. **Quality change mid-spray:** the maps rebuild with no error, and the water clears. Checked by hand.

---

### Task 1: Patch maths (`patch.js`)

**Files:** Create `drone/zd1000/wash/patch.js`; Test `tests/zena-wash.test.mjs`.

**Interfaces:**
- Produces `createPatch({ size = 10, recentre = 2, snap = WALL.w / 2048 })`, which returns:
  - `x0`, `y0`, `size`: wall metres
  - `follow(x, y) -> boolean`: true when it moved
  - `toUV(x, y)`, `fromUV(u, v)`
  - `rect() -> [u0, v0, u1, v1]`: in full-wall UV
- The first `follow` centres the patch on the point. Later calls move it only when the point is more than `recentre` from the centre. A move re-centres on the point, snapped to multiples of `snap`.

- [ ] Tests:
  - `patch maps wall to uv and back`: round-trips, and `rect` matches `x0 / WALL.w`.
  - `patch recentres with hysteresis and snaps to texels`: `follow(15, 15)` then `follow(16, 15)` gives false; `follow(17.5, 15)` gives true, and `x0 / snap` is an integer within 1e-9.
- [ ] Watch them fail; implement; watch them pass; commit `Zena: Wash detail patch maths (stimming-5j4s)`.

### Task 2: High-detail dirt in the patch

**Files:** Modify `drone/zd1000/wash/grime.js`.

**Interfaces:**
- `createGrime(renderer, { size, patchSize = 2048, clean })` adds:
  - `hi`: the patch dirt texture
  - `setPatch(patch, moved)`
  - `writeBack()`
- `stamp(stroke, dt)` now stamps the patch (stroke points in patch UV).
- `deposit`, `regrow` and `update` work on both maps.
- Passes:
  - `FILL_FS`: new patch texel = old patch where the old rect covers it; else `initDirt_hi(p) * clamp(full / max(initDirt_lo(p), 0.05), 0, 1.2)`. Here `initDirt_hi` is `initDirt` plus fine noise (`gn(p * 60.0)` ±0.05), and `initDirt_lo` is `initDirt` alone.
  - `BACK_FS`: the full map, scissored to the patch rect, reads the patch's mean over the texel (four taps).
- [ ] Implement, `node --check`, commit `Zena: Wash high-detail dirt patch (stimming-5j4s)`.

### Task 3: High-detail water in the patch, with the washer's blast

**Files:** Modify `drone/zd1000/wash/water.js`.

**Interfaces:**
- `createWater(renderer, { size, patchSize, dirt, dirtHi, still })` adds:
  - `hi`: the patch water texture
  - `setPatch(patch, moved)`
  - `step(dt, t, stroke)`: steps the patch, writes it back into the full map, then steps the full map with no jet
- The patch pass, beyond phase 2's pass:
  - The washer's `push()`: the blast drives water away from the fan line, `1.1 * exp(-l / 0.05)` in m/s, where l is metres from the fan line.
  - The overspray wet band round the stroke (`0.75`, edge `hl + 0.06`).
  - Rivulets draw into the patch when inside it, and into the full map when outside.
  - A shift pass on a move: the old patch where it overlaps, else the full map upsampled.
- [ ] Implement, `node --check`, commit `Zena: Wash high-detail water patch (stimming-5j4s)`.

### Task 4: The washer's water shading on the facade

**Files:** Modify `drone/zd1000/wash/facade.js`.

**Interfaces:**
- Uniforms: `uDirtHi`, `uWaterHi`, `uPatch` (vec4: u0, v0, u1, v1), `uTxW` (water texel in patch UV).
- Inside the patch, sample the hi maps, blending to the full maps over the last 0.5 m. Then port these terms into the patch's chunks:
  - The water slope `wx, wy` from depth central differences, and refraction `ruv = uv - (wx, wy) * 0.006 * film`, used for the albedo and dirt reads.
  - The base `N` is the wall's. The water normal is `Nw = normalize(vec3(-(wx, wy) * 0.9 + rp * 0.35, 1))`, where `rp` is two noises of `p * 70.0` scrolled down at 0.9 m/s. Nw is the clear-coat normal. The coat is `film`, or wet × 0.55 × (1 − rough), with coat roughness 0.05 (0.24 where only wet).
  - Wet darkening and deepening: `walb` with porosity 0.6 on concrete and 0.1 on glass, and saturation 1.2.
  - Mud:
    - `conc`
    - silt streaks along the flow: `noise(vec2(sq.x * 90, sq.y * 14) + t * (0, 0.6))`, with axes from the flow, falling back to down the wall
    - `swirl`
    - `mudLit` from the mud colour
    - the thin-water tint and `mudA`
    - the tide-line `rim`
  - Foam: the washer's clumps `fb` and `fo`, and tan foam.
  - The jet's line on the wall: white, flickering, `exp(-d² / 3e-5)` along the fan.
  - Reduced motion holds every noise still.
- [ ] Implement, `node --check`, commit `Zena: Wash water shading from Pressure washer (stimming-5j4s)`.

### Task 5: Wiring and Tom's look

**Files:** Modify `drone/zd1000/wash/main.js`, the bean.

- [ ] Steps:
  - Create one patch. Call `patch.follow(pose.x, pose.y + NOZZLE.dy)` each frame. On a move, call `grime.setPatch` and `water.setPatch`, then set `uPatch`.
  - The stroke goes in patch UV: `patch.toUV` on the hit.
  - Rivulets keep wall metres.
  - Reset clears both levels.
- [ ] `node --test tests/zena-wash.test.mjs` and `npm test`: only the 3 older failures.
- [ ] Commit `Zena: Wash detail patch wired; phase 2b (stimming-5j4s)`. Tom looks.
