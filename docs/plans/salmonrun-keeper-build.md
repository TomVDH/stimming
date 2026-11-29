# Salmon run, stream keeper: build plan

Status: superseded on 2026-11-29 by the still weir view (bean `stimming-3ueq`); the keeper game was built, then deleted · Bean: `stimming-re1y`

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Salmon run into a stream keeper's year: seasons that run themselves, a camera that follows the story, live placing of logs, boulders and gravel, a spawning run that answers it, and a quiet tally.

**Architecture:** Pure logic (year clock, bed edits, redds, tally, shots) lives in `salmonrun/src/keeper/` as plain TypeScript with no `three` import, so `node --test` runs it directly. Scene modules read that logic each frame. The flow solve, the fine fluid, the water and the fish stay; the year drives the solve's discharge, and bed edits write the solve's bed.

**Tech Stack:** three.js 0.170 (importmap), TypeScript bundled by `tools/build.mjs`, `node --test` for logic, the in-app pane on port 8000 for visual checks.

**Spec:** [salmonrun-keeper.md](salmonrun-keeper.md). Read it with this plan.

## Global Constraints

- Commit only through `tools/commit.sh -m "Salmon run: <what> (stimming-re1y)" -- <paths>`; shared files by `--hunks`.
- One visual change per task. Tom judges each one live, in motion, before the next starts.
- No explainer copy on the page. The tally card carries five one-word labels only: Run, Redds, Winter, Fry, Next.
- Sound stays off. No new library; importmap word for word.
- The sleep rule stands: 60 s after the last input the creek eases to a stop and the year pauses; input resumes it.
- Each load starts year one on the stock creek. localStorage holds settings only.
- Light follows the season, not the device clock: late summer 15.5 h, fall 9 h with weather 0.45, winter 17.2 h with weather 0.85, spring 8.5 h with weather 0.15.
- Reduced motion: camera cuts instead of moves; no leaps; the year still runs only while awake.
- Procedural assets only. Size under 7.5 MB.
- QA in the in-app pane only; no Playwright, no Chrome; no own servers.

## Review Focus

1. Skip pressed many times in a row, or during a camera move: the year lands on the start of the next season each time, the camera eases from where it is, nothing doubles.
2. Placing over the existing step logs, at the grid edge, or on dry bank: the piece is refused (no budget spent), never written into the bed.
3. Sleep in the middle of a season or a flood: on wake the year, flow and camera resume from the same point; no jump in flow.
4. A season ends while a fish is mid-leap or mid-dig: the fish finishes its action; no fish is lost or snapped.
5. A flood peak that leaves the banks: the peak drops until the wetted cells stay off the grid's side walls (checked in Task 1).

---

### Task 1: Year clock (stage 5)

**Files:**
- Create: `salmonrun/src/keeper/year.ts`
- Create: `tests/salmonrun-year.test.mjs`
- Modify: `salmonrun/src/loop.ts`, `salmonrun/src/setup.ts` (bar: Skip action), `salmonrun/src/world/ground.ts` (light from `dayAt`)

**Interfaces:**
- Produces: `type Season = 'summer' | 'fall' | 'winter' | 'spring'`; `SEASONS: readonly { id: Season; length: number }[]` with lengths 120, 150, 90, 120 s; `interface YearState { year: number; season: Season; t: number; flow: number; hour: number; weather: number }`; `makeYear(): { step(dt: number): YearState; skip(): YearState; at(): YearState; onSeason(fn: (s: Season, year: number) => void): void }`; `flowAt(season: Season, t: number): number`.
- `flowAt` values: summer 0.6; fall 1.5 rising to 3 with two rain pulses; winter peak `FLOOD` (start 7) at t 0.3, easing to 3 by t 1; spring 1.5.

- [ ] **Step 1: Write the failing tests** in `tests/salmonrun-year.test.mjs`:
  - `seasons run in order and the year turns after spring`: step 480 s in 1/30 s steps; `onSeason` hears fall, winter, spring, summer; `at().year === 2`.
  - `skip lands on the next season start`: from summer t 0.4, `skip()` gives `{ season: 'fall', t: 0 }`; three more skips give summer of year 2.
  - `flow follows the schedule`: `flowAt('summer', 0.5) === 0.6`; `flowAt('winter', 0.3)` equals `FLOOD`; `flowAt('spring', 0.5) === 1.5`; fall values stay in 1.5 to 3.
  - `flow has no jump at season edges`: `|flowAt(a, 1) - flowAt(b, 0)| < 0.05` for each neighbouring pair.
- [ ] **Step 2: Run** `node --test tests/salmonrun-year.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `keeper/year.ts`** with the interfaces above and the season light from Global Constraints. No `three` import.
- [ ] **Step 4: Run the test again.** Expected: PASS.
- [ ] **Step 5: Wire it.** `loop.ts` steps the year by the same simulated dt as the solve (so it pauses asleep), eases the solve's flow toward `flowAt` over 4 s, and sets `SUN` and the hemisphere from `dayAt(hour)`. The bar gets `actions: [{ verb: 'skip', label: 'Next season', key: 'N', onPress }]`. The Dev discharge slider overrides the schedule until the next season.
- [ ] **Step 6: Flood check.** In the pane with `?dev`, skip to winter, wait for t 0.3, read `__qa.field.h` on columns 0 to 3 and NX-4 to NX-1. Expected: no wet cells. If wet, lower `FLOOD` by 0.5 and repeat; record the final value in the toy doc.
- [ ] **Step 7: Check live**: four seasons pass with Skip; light and flow change; no console errors. Update `docs/toys/salmonrun.md` (stage table, controls). Commit `salmonrun/src docs/toys/salmonrun.md tests/salmonrun-year.test.mjs`.

### Task 2: Camera director (stage 6)

**Files:**
- Create: `salmonrun/src/keeper/shots.ts`, `tests/salmonrun-shots.test.mjs`
- Create: `salmonrun/src/view/director.ts`
- Modify: `salmonrun/src/view/camera.ts`, `salmonrun/src/setup.ts` (Dev rows)

**Interfaces:**
- Consumes: `YearState` (Task 1); `fish` positions (`fish/school.ts`).
- Produces: `type ShotId = 'plan' | 'follow' | 'leap' | 'wide' | 'gravel' | 'shallows'`; `interface Shot { eye: [number, number, number]; look: [number, number, number]; fov: number }`; `SHOTS: Record<ShotId, Shot>`; `shotFor(s: YearState): ShotId` (summer plan; fall follow; winter wide; spring gravel for t < 0.5, then shallows); `blend(a: Shot, b: Shot, k: number): Shot` with smoothstep easing.
- `director.ts`: `export function aimCamera(s: YearState, dt: number): void`; a move lasts 3.5 s; `leap` cuts in when a leap starts, at most once a minute, for 4 s; `follow` aims at the centroid of the densest 3 m cell of fish, smoothed over 2 s. Reduced motion: `blend` with k = 1.

- [ ] **Step 1: Write the failing tests**: `shotFor` returns the shot per season and spring half; `blend(a, b, 0)` equals `a`, `blend(a, b, 1)` equals `b`, `blend` at 0.5 lies between and is eased (not linear at 0.25).
- [ ] **Step 2: Run** `node --test tests/salmonrun-shots.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement `keeper/shots.ts`.** The `plan` shot starts at eye (-4, 16, 2), look (-4, 0, -0.5), fov 50; the others start from the current `CAM` and are tuned live.
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Implement `view/director.ts`** and replace the fixed `CAM` use. Dev: a `Shot` choice row picks which shot the camera rows edit; editing pauses the director; Copy gives the `SHOTS` entry.
- [ ] **Step 6: Check live** through all seasons with Skip, twice in a row mid-move (Review Focus 1). Update the toy doc. Commit.

### Task 3: Placing (stage 7)

**Files:**
- Create: `salmonrun/src/keeper/edits.ts`, `tests/salmonrun-edits.test.mjs`
- Create: `salmonrun/src/play/place.ts`
- Modify: `salmonrun/src/sim/bed.ts` (a `gravel: Float32Array` on `Bed`), `salmonrun/src/sim/solve.ts` (`refreshBed(rect)`), `salmonrun/src/world/ground.ts` (`refreshGround(rect)`), `salmonrun/src/world/logs.ts` (export `logGeometry`), `salmonrun/src/input.ts`, `salmonrun/src/setup.ts` (choice Log, Boulder, Gravel)

**Interfaces:**
- Produces in `keeper/edits.ts` (grid metres, xs across, ys along):
  - `interface Rect { i0: number; j0: number; i1: number; j1: number }`
  - `interface Piece { id: number; kind: 'log' | 'boulder' | 'gravel'; xs: number; ys: number; angle?: number; len?: number; r?: number }`
  - `makeKeeper(bed: Bed): { budget(): { log: number; boulder: number; gravel: number }; place(p: Omit<Piece, 'id'>): Rect | null; remove(id: number): Rect | null; wash(cells: number[]): Rect | null; pieces(): Piece[]; newYear(): void }`
  - `wash` (the winter flood, Task 6) clears `gravel` in the given cell indices and takes its 3 cm back; logs and boulders never wash.
  - Budgets a year: log 3, boulder 6, gravel 20 m². Caps on the creek: 9 logs, 18 boulders.
  - A log raises a band 0.3 m wide by `r` (0.3 to 0.45) along its line; a boulder adds `h * exp(-1.6 q)` as `buildBed` does; gravel paints a 0.5 m disc, sets `gravel` to 1 and adds 3 cm.
  - `place` returns `null` (no budget spent) when the piece overlaps a step log (`|ys - (s - 0.45)| < 1` for `s` in `STEPS`), lies within 1 m of the grid edge, or a boulder or gravel centre sits on dry bank (`h0 === 0` and height above water over 0.3 m).
  - `remove` restores the exact heights it changed (the keeper stores a per-piece delta).
- Produces: `refreshBed(rect: Rect): void` (rewrites the rect in `bedTex`, gravel in `.z`); `refreshGround(rect: Rect): void` (positions, normals and colours in the rect plus a 2-cell margin; gravel colour pale `0x8f826d`).

- [ ] **Step 1: Write the failing tests**: `wash` clears gravel and takes back its rise; a boulder raises the bed under its centre and spends one; a refused place (on a step log, at the edge, on dry bank) returns `null` and spends nothing; `remove` restores heights exactly; the seventh boulder in one year is refused; `newYear` restores the budget but the nineteenth boulder on the creek is refused; gravel sets `gravel` in its disc only.
- [ ] **Step 2: Run** `node --test tests/salmonrun-edits.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement `keeper/edits.ts`.**
- [ ] **Step 4: Run the test.** Expected: PASS.
- [ ] **Step 5: Implement `play/place.ts`**: the bar choice picks the piece; tap places a boulder; drag places a log (start to end, length clamped 2 to 6 m) or paints gravel; tap on a placed piece removes it. Placing works in summer only; in other seasons the choice is disabled. Log meshes use `logGeometry`.
- [ ] **Step 6: Check live**: place each piece in summer; the solve and fine flow answer within a few seconds (pool below a log, eddy behind a boulder); Review Focus 2 cases refuse. Update the toy doc. Commit.

### Task 4: Salmon look (stage 8)

**Files:**
- Modify: `salmonrun/src/fish/body.ts`

**Interfaces:**
- Produces: four shoals (`chum-m`, `chum-f`, `pink-m`, `pink-f`), each an `InstancedMesh` with `aPhase`, `aAmp`, `aTint` and a new `aSpent` (0 to 1) attribute; `shoals: Record<'chumM' | 'chumF' | 'pinkM' | 'pinkF', Shoal>`.
- Bodies: kype jaw and teeth on males (a hooked lower jaw tip), the pink male hump 0.07, pectoral and pelvic fins added, a deeper forked tail.
- Colours as in the spec's Look list. `aSpent` fades colour toward grey, adds white fungus patches (noise over 0.6) and frays the tail (alpha cut on the tail edge).

- [ ] **Step 1: Build the four bodies and colours.** A Dev row `Fish look` shows one fish of each kind, still, in a row in the shallows, for a close look.
- [ ] **Step 2: Backs in the shallows**: the swim depth lets the dorsal fin break the surface where water is under 25 cm.
- [ ] **Step 3: Check live** with Tom, close up and at the follow shot. Update the toy doc. Commit.

### Task 5: Salmon behaviour (stage 9)

**Files:**
- Create: `salmonrun/src/keeper/redds.ts`, `tests/salmonrun-redds.test.mjs`
- Modify: `salmonrun/src/fish/school.ts`

**Interfaces:**
- Produces in `keeper/redds.ts`: `reddSiteOk(depth: number, speed: number, gravel: number, taken: boolean): boolean` (gravel ≥ 0.5, depth 0.15 to 0.5, speed 0.3 to 0.8); `interface Redd { id: number; xs: number; ys: number; eggs: number; alive: boolean; scour: number }`; `makeRedds(): { add(xs: number, ys: number): Redd; near(xs: number, ys: number, r: number): Redd | null; all(): Redd[]; clear(): void }`; `EGGS = 2500`.
- Fish modes: `hold | push | leap | pair | dig | spawn | spent | carcass`. The run arrives over the first 60 % of fall from the downstream end; the run size is `Next` from the tally (year one: 90).
- Hold motion: yaw ±6°, pitch ±4°, fin scull, jostle when nearer than 0.5 m. Loose groups: holding fish pull toward neighbours within 2 m.
- Pair: a female in fall with a free site within 3 m that passes `reddSiteOk` claims it; one or two males follow; the larger male chases others off.
- Dig: 20 to 40 s; the female rolls 70° on her side, tail beats at 2.5 Hz, a gravel plume (12 sand-coloured particles a beat) and a pale oval grows on the bed (written to a redd overlay, Task 6 draws it).
- Spawn: 3 s side by side, mouths open, shiver; the redd gets `EGGS`.
- Spent: `aSpent` climbs over 30 s; the fish drifts to slack water and dies; a carcass lies on the bed and washes down when speed passes 1 m/s.

- [ ] **Step 1: Write the failing tests** for `reddSiteOk` at each bound and for `near` and `add`.
- [ ] **Step 2: Run** `node --test tests/salmonrun-redds.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement `keeper/redds.ts`.** Run the test. Expected: PASS.
- [ ] **Step 4: Rework `fish/school.ts`** to the modes above; a fish mid-leap or mid-dig finishes at a season edge (Review Focus 4).
- [ ] **Step 5: Check live**: a whole fall with gravel placed in a good spot (redds dug) and none (no redds). Update the toy doc. Commit.

### Task 6: Eggs, flood, fry and tally (stage 10)

**Files:**
- Create: `salmonrun/src/keeper/tally.ts`, `tests/salmonrun-tally.test.mjs`
- Create: `salmonrun/src/play/fry.ts`, `salmonrun/src/play/card.ts`
- Modify: `salmonrun/src/world/ground.ts` (redd ovals through a small overlay texture in the ground shader), `salmonrun/src/play/place.ts` (calls `wash` on scoured gravel)

**Interfaces:**
- Produces in `keeper/tally.ts`: `interface Tally { year: number; run: number; redds: number; winter: number; fry: number; next: number }`; `FRY_PER_REDD = 500`; `MARINE = 0.015`; `nextRun(fry: number): number` = `clamp(round(fry * MARINE), 40, 160)`; `scourStep(redd: Redd, speed: number, dt: number): void` (loses the redd after 4 s over 1.5 m/s).
- `card.ts`: a DOM card in the stage corner, five rows `Run`, `Redds`, `Winter`, `Fry`, `Next`, and the year; numbers only change at their season's end. Styled from `DESIGN.md` tokens.
- `fry.ts`: in spring, 30 visible fry per surviving redd at most 400 in all; they hold in water under 20 cm and speed under 0.3 m/s, then drift downstream as smolts in the last third of spring.

- [ ] **Step 1: Write the failing tests**: `nextRun(0) === 40`; `nextRun(20 * 250) === 75`; `nextRun(1e6) === 160`; `scourStep` loses a redd after 4 s at 1.6 m/s and keeps it at 1.4 m/s.
- [ ] **Step 2: Run** `node --test tests/salmonrun-tally.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement `keeper/tally.ts`.** Run. Expected: PASS.
- [ ] **Step 4: Redd ovals, winter scour (gravel and ovals wash out), fry, smolts, the card.**
- [ ] **Step 5: Check live**: two full years, one with good gravel work and one without; `Next` differs. Update the toy doc. Commit.

### Task 7: Underwater shot (stage 11)

**Files:**
- Modify: `salmonrun/src/water/surface.ts`, `surface.frag.glsl` (underside), `salmonrun/src/view/director.ts`

**Interfaces:**
- When the camera's eye is under the water surface at its spot: `scene.fog` becomes tannin fog (colour `0x1c1208`, near 0.1, far 2.8 m); the water mesh draws its underside (Snell's window: the sky and bank through a 97° cone, total reflection of the dark bed outside it); mist and flecks hide.
- The `gravel` shot sits 15 cm above a surviving redd, looking along the flow.

- [ ] **Step 1: Underside and fog.** **Step 2: Gravel shot aimed at a live redd** (falls back to the shallows shot when none). **Step 3: Check live**, then update the toy doc and commit.

### Task 8: Bear (stage 12)

**Files:**
- Create: `salmonrun/src/bear/rig.ts`, `salmonrun/src/bear/walk.ts`

**Interfaces:**
- Consumes: carcass positions from `fish/school.ts`.
- A drawn rig (body, head, four legs with two joints, no model file). In fall after the first carcass, at most once a season: walks in from the forest, wades to a carcass, takes it, walks back into the trees. Each wading foot calls `touch()`; fish within 3 m flee. Off with reduced motion.

- [ ] **Step 1: Rig and walk cycle.** **Step 2: The visit.** **Step 3: Check live**, update the toy doc, commit.

### Task 9: Finish (stage 13)

**Files:**
- Modify: `toys.json` (access record, by hunk), `docs/toys/salmonrun.md`, `salmonrun/index.html` (aria-label)

- [ ] **Step 0: Look debt** (Tom, 2026-11-29, after stage 7: "not very convincing"; keep building, polish here). Each item is one change, judged live:
  - The water: flat paint, a grey stair-stepped rim, no reflection or sense of current from above. Done 2026-11-29: canopy mirror, per-pixel shore, pebbled bars, mist by weather; awaits Tom's look.
  - Flat light: no shadows, no canopy, no dappled light; everything floats.
  - The pieces: iron-filing fish, a sausage log, confetti foam, smudge mist. After stage 8: the water's grey sky sheen washes the fish colours out; the kype is too small to read from the bank.
  - Scan of 2026-11-29 (Tom: "whitewater and flow" first). Done: step logs are weirs in the solve; the fine fluid, cream blobs and fleck dots are gone; whitewater and standing waves come from the Froude number and the surface's fall; ripples run downstream; the summer leap no longer kills. Open: the story does not run hands-off (no gravel, no redds, four empty steps); the sleep rule cuts an 8-minute story at 60 s.
  - Tom, 2026-11-29, on the whitewater rebuild: "it looks goddamn awful ... the previous iteration was much better". Reverted whole. It bundled seven changes in one step; any next try changes one thing and is judged before the next. Kept: the summer leap no longer kills the fish.
  - The idea or the view: Tom says the top-down keeper view or the keeper game does not land yet. Settle what lands with Tom before the other debt items.
- [ ] **Step 1:** Access record: motion `calm`, flash `none`; reduced motion as in Global Constraints.
- [ ] **Step 2:** Phone layouts 375 x 812 and 812 x 375: each shot frames the creek; the card and the bar do not overlap.
- [ ] **Step 3:** Size under 7.5 MB; frame rate 30 fps or better on a visible pane through a whole year.
- [ ] **Step 4:** `npm run check`, all `node --test tests/salmonrun-*.test.mjs` pass. Update the doc. Commit. Tom signs off; only Tom sets `data-done`.
