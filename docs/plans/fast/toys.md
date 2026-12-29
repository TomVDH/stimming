# FAST C: the slow toys, one at a time

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

Status: active, waits on Tom's yes and Gate A · Bean: see `README.md`, Tracker

**Goal:** each toy in the table below draws its first frame in 5 s or less with cold shaders, 3 s where a recipe allows, with the same picture.

**Architecture:** one toy, one bean, one session. The bench names the cause. Each cause has one recipe. The same bench proves the result.

**Tech Stack:** as each toy stands. No port, no version bump, no new library.

**Spec:** `docs/plans/fast/README.md`.

## Global Constraints

- One toy per session. Never roll a change across toys.
- The picture stays the same. Recipe R5 shows a lighter picture first: it needs Tom's yes for each toy.
- A shared module changes only in its own bean with Tom's yes. A toy never gets its own copy of one.
- A toy on final slate changes only if Tom said yes to Q4 in `README.md`: pop, eyes, magnet, kaleido, turing, lava, pendulum, opal, morpher, balloons, prism, putty, rain, tvtree.
- Toy work commits to `main` through `tools/commit.sh`, only when the main checkout is up to date. Today it is far behind `origin/main`, so use a worktree and a PR until Tom says otherwise.
- Two sessions per toy at most. A toy still over 5 s then goes to Tom with its numbers, and the session stops.
- Skills: `threejs-performance` always; `threejs-postprocessing` for a composer; `threejs-shaders` for a `ShaderMaterial` or `onBeforeCompile`; `webgpu-threejs-tsl` for a WebGPU toy; `threejs-asset-pipeline` for a `.glb`.

## Review Focus

1. The second visit: shaders come from the cache, and the toy must not wait for a step that is already done.
2. A resize or a tab switch in the middle of the load: no freeze and no blank stage.
3. A failed file: the toy draws without it, or shows its `.fail` line. The intro never hangs.
4. The first touch right after the intro: nothing compiles then. Read `renderer.info.programs.length` before and after.
5. Detail on Low and on High: a compile-time constant that changes with Detail makes a new program. Time both.

---

### Task C0: The shell's share of every load

**Files:** Modify `shared/annex.js`, `shared/stim.ts`, `shared/intro.ts`, `tools/build.mjs`, `tools/assemble-site.mjs` · Create `shared/mark.svg` · Test `tests/toymeta.test.mjs`

A change in `shared/`: its own bean, Tom's yes first. It helps all the toys at once, most on the live site, where each request costs a trip.

**Interfaces:** Produces `shared/meta/<id>.json`, git-ignored: the toy's `toys.json` record. `toysData()` stays for callers that need the full list.

- [ ] **Step 1: Baseline.** Live sample of ten toys (`bench.md`, Task A6, Step 3), five loads each, empty cache.
- [ ] **Step 2: The mark.** `annex.js` fetches the whole menu page (108 KB), only to copy the maker's mark from its footer. Save the mark as `shared/mark.svg`, and load that. Test: no file in `shared/` fetches `index.html`.
- [ ] **Step 3: The record.** Each page fetches all of `toys.json` (155 KB) with `no-cache` for one record. `build.mjs` writes one small file per toy. `intro.ts` and `stim.ts` read it, and fall back to `toys.json` on a 404. Test: each toy's file deep-equals its record.
- [ ] **Step 4: The module chain.** `signal.js` pulls 18 modules, three levels deep. `stim.js` pulls 13. Read both graphs with esbuild's metafile. Add the missing levels as `modulepreload` links through `tools/ogtags.mjs`'s way of writing a marked block, in one new tool, `tools/preloads.mjs`. Test: each page in scope preloads each static module it reaches in `shared/`.
- [ ] **Step 5:** Run the live sample again after the merge. Expected: the median falls, and no toy gets slower by 10%. Write both to `docs/perf/live.md`.

---

## The toy loop

Every toy task below uses these steps. Copy them into the toy's bean as its checklist.

- [ ] **1. Read.** The toy's bean, `docs/toys/<id>.md`, and its rows in `docs/plans/preload-audit.md`. The audit lists its known load faults with line numbers. Check each line again first.
- [ ] **2. Measure.** Bench `?only=<id>&mode=cold`, three times. One toy needs no slot from Tom, but stop at once if he asks. Drop a `noisy` row and run it again. Write the three rows in the bean. The median is the "before".
- [ ] **3. Picture before.** In the pane at 1280 by 800, with the toy's `?dev` still or `?still` view if it has one, take a screenshot. Same seed, same time of day.
- [ ] **4. Name the cause** from the row:

| The row shows | Cause | Recipe |
|---|---|---|
| `linkEnd - linkStart` over half of `ff`, `link` near 0 | Slow compile, already async | R3, R4, then R5 |
| The same, and `link` is over 500 | Slow compile that blocks the page | R1 first, then R3 |
| three.js, `link` over 500 and a composer in the toy | A pass compiles at the first draw | R2 |
| `programs` over 30 | Too many programs | R6 |
| `linkStart` over 1500 | Work before the first shader | R7, R8 |
| `assetEnd` near `ff` | Waits for files | R8 |
| `block` high, and `link` low | JavaScript on the main thread | R7 |
| No `ff` at all | The load waits for something that never comes | Read the toy's `ready` path and the console first |

- [ ] **5. Apply one recipe.** Measure again. Keep it only if the median falls by 10% or more. Then take the next recipe.
- [ ] **6. Picture after.** Same view as step 3. Any difference you can see: undo it, or ask Tom.
- [ ] **7. Check** `npm test`, `npm run check`, a clean console, a resize during the load, a hidden tab during the load, the second visit, reduced motion.
- [ ] **8. Record.** Before and after in the bean and in `docs/toys/<id>.md`. Add the bean to `docs/perf/beans.json`. Commit. Run `tools/loadreport.mjs --write` with the new row.
- [ ] **9. Hand over.** Open `http://localhost:8000/<id>/?dev` in the pane and send both screenshots as files. Tom judges.

## Recipes

**R1. Link without a block.** Raw WebGL2. Make all programs first with `program()` from `shared/gl.js`, then `await linked(gl, set)`. Never read a status, a location or a log between two links. Reference: `deepvent`. `walker`, `rupert` and `window` block for their whole link today.

**R2. Compile for the real target.** three.js with a composer. `compileAsync` with no render target builds an sRGB program, and the composer then needs a second one. Set the composer's target first, as `compileFor` in `sonder/main.js` does: 40.8 s became 26 s. Compile each post material too. Proof: `renderer.info.programs.length` is the same before and after the first drawn frame.

**R3. A lighter shader for D3D.** On Windows, ANGLE turns GLSL into HLSL, and Microsoft's FXC compiles it. FXC copies each function into each place that calls it. Time it offline:
1. In the pane, read `gl.getExtension('WEBGL_debug_shaders').getTranslatedShaderSource(fs)` for the slow program, and save it as `<id>.hlsl` in the scratchpad.
2. `python tools/fxc/fxc.py <id>.hlsl` prints the time. Use its CPU seconds: other work on the PC does not change them. It needs no browser and no slot.
3. Cut the costs in this order, and time after each:
   - A function called from many places: call it once, in a loop or with picked arguments.
   - A write to an array at an index that changes as it runs: give each item a fixed place. In Sonder this alone was 9 of 26 s.
   - A march that calls a heavy noise two or more times per step: one call per step, or a small baked texture.
   - A loop with a fixed count and a heavy body: FXC may unroll it. Pass the count as a uniform. Measure the frame time too, since this can slow the frame.
   - Code that draws nothing today: delete it.
4. Keep the maths the same. The picture check decides.

**R4. Split the rare part out.** Move a branch that few pixels use (an egg, a storm, a second view) to its own program, and compile it in `later()`. Split by what the first view shows. A split only pays if the first program gets much lighter: Sonder's first split did not.

**R5. Light first, full later. Visible: ask Tom.** A small shader draws the first frame: the same shapes, light and colour, without the fine parts. The full one compiles behind it and dissolves in over about 1 s. Reference: Sonder, 26 s to about 4 s (`stimming-nb95`). Use it only after R1 to R4, when the toy is still over 5 s.

**R6. Fewer programs.** three.js. Materials with the same settings share one program, so look for a setting that differs for no reason: a map on one and not the other, `flatShading`, a light count that changes, a `customProgramCacheKey` per mesh. WebGPU: compile only what the first view draws. Use `Fn(...).setLayout({ name, type, inputs })`, so a TSL function becomes one WGSL function and is not copied into each call.

**R7. Work off the main thread.** A bake with fixed input becomes a file, made by a script in the toy. A bake with a random seed goes to a worker (`tvtree/src/models/tree.ts`) or into slices with `await idle()` between them. Nothing blocks for over 50 ms.

**R8. First things first.** Before the first frame, load only what the first view shows. The rest goes in `later()`. A large image gets a small version first. A `.glb` goes through `gltf-transform`, and the toy's look stays the same. A fetch that the first frame needs starts with a `preload` link in the head.

## The toys

Measured on 2026-12-19: Browser pane, 1024 by 768, RTX 3070, Ryzen 7 5800X3D, ANGLE D3D11, shaders cold, libraries from the CDN cache, one run each, while other sessions worked on the same PC. Use it for the order and the cause, not as a baseline: the same shader read 12.5 s and 23 s within minutes. Task A6 replaces this table. Times are in seconds. `Compile` is from the first link to the last one. `Blocked` is the time the page could not react.

### C1: the Vistas over 5 s

| Toy | Tier | First frame | Compile | Blocked | Programs | First recipe | Lead |
|---|---|---|---|---|---|---|---|
| `railgun` | S | 74.5 | 74.1 | 49.5 | 112 | R2 | `src/main.ts:64` to `:92` shows every hidden piece (the charge, the shot, the hit), compiles them all and renders, before the first frame. Move that warm-up to `later()`. It also sets no target before `compileAsync`. Then R6, R3 |
| `trainride` | S | 40.7 | 39.4 | 35 | 140 | R2 | `src/main.ts:28` races `compileAsync` against 4 s, then draws, so the rest of the compile blocks the page. Then R6, R3 |
| `tornado` | S | 31.6 | 30.9 | 10.8 | 34 | R3 | One scene program is most of it. R2 for the rest. Frame rate stays in `stimming-wudc` |
| `carwash` | S | 11.2 | 9.9 | 1.9 | 18 | R3 | The compile is async already |
| `benelux` | S | 10.1 | 9.0 | 6.1 | 151 | R6 | 3.6 MB of shader text in 151 programs. Then R7. 9.2 MB of assets, so R8 for the live site |
| `window` | S | 7.9 | 7.4 | 7.0 | 13 | R1 | The whole link blocks. Then R3 |
| `tarpwrap` | S | 7.9 | 7.1 | 3.7 | 70 | R6 | Then R7 |
| `flarestack` | S | 5.6 | 5.4 | 2.6 | 48 | R2 | Then R3 |

### C2: the other S and A toys over 5 s

| Toy | Tier | First frame | Compile | Blocked | Programs | First recipe | Lead |
|---|---|---|---|---|---|---|---|
| `cauldron` | S | 16.8 | 16.9 | 1.8 | 52 p | R6 | One WGSL module is 182 KB: use `setLayout` |
| `jethover` | S | 15.1 | 14.7 | 2.5 | 94 p | R6 | No compile call has a deadline (audit, fault 11) |
| `beer` | S | over 14.9 | 14.5 | 2.9 | 90 p | R6 | No mark; A5 first. 1.9 MB of WGSL |
| `fruit` | A | 11.8 | 11.6 | 11.0 | 31 | R2 | `src/main.ts:1346` draws before `compileAsync` (audit, fault 4) |
| `observatory` | S | 10.2 | 9.8 | 1.7 | 28 | R3 | Then R2 for the passes |
| `tablecloth` | A | 9.1 | 6.5 | 8.5 | 74 | R7 | 2.6 s pass before the first shader. `compileFor` is there; find what still blocks |
| `deepfield` | S | 9.1 | 8.1 | 1.0 | 116 p | R6 | Link `stimming-w4gk`, `stimming-irjy` |
| `planetarium` | S | 8.2 | 6.9 | 1.7 | 38 p | R6 | Then R8 with `stimming-1x27`: 29 maps load first, 13.7 MB |
| `neon` | A | 7.9 | 7.8 | 0 | 6 | R3 | One 28 KB shader |
| `pool` | A | 6.0 | 5.8 | 0.1 | 8 | R3 | One 27 KB shader |
| `broodsnijder` | S | 5.4 | 5.0 | 5.3 | 33 | R2 | `src/main.ts:3450` draws before `compileAsync` (audit, fault 4). Then R7 |
| `tvtree` | A | none in 45 | 4.7 | 3.4 | 33 | Ready path | The links ended at 6.4 s and no first frame came. Final slate |

### C3: the rest over 5 s

| Toy | Tier | First frame | Compile | Blocked | Programs | First recipe | Lead |
|---|---|---|---|---|---|---|---|
| `lava` | none | 17.7 | 17.5 | 0.1 | 2 | R3 | One 39 KB shader. Final slate. 12.5 s cold and 0.03 s from the cache |
| `catapult` | none | 16.1 | 15.7 | 1.2 | 61 p | R6 | `carrier.glb` is 2.5 MB: R8 |
| `rupert` | C | 12.5 | 12.3 | 12.4 | 5 | R1 | `src/main.ts:89` reads each link. Then R3 |
| `walker` | none | 9.0 | 8.9 | 8.9 | 22 | R1 | The whole link blocks, and there is no `compileAsync` |
| `terrarium` | none | 9.0 | 8.8 | 8.8 | 29 | R2 | No `compileAsync` |
| `kintsugi` | none | 8.3 | 8.1 | 0.5 | 3 | R3 | One 25 KB shader |
| `spark` | none | 6.3 | 6.1 | 0.4 | 63 p | R6 |  |
| `motorway` | C | not read |  |  |  | Ready path | The server dropped its load twice. An earlier run blocked for 5.3 s. A5 first |

### C4: S, A and Vistas between 3 and 5 s

| Toy | Tier | First frame | Compile | Blocked | Programs | First recipe | Lead |
|---|---|---|---|---|---|---|---|
| `subway` | C | about 4.9 | 4.8 | 4.3 | 16 | none | No mark; A5. It is in the Vistas, so it gets one recipe: R1 |
| `albedo` | S | 4.6 | 4.5 | 1.2 | 21 | R2 | Then R3 |
| `windfarm` | S | about 4.6 | 4.5 | 4.5 | 16 | R1 | No mark; A5 first. In the Vistas |
| `frietkot` | A | 3.1 | 3.0 | 2.5 | 72 | R6 | Waits on files until 2.5 s: R8 |

`p` marks WebGPU pipelines. Seven more toys read between 3 and 5 s and pass: stirbar 4.8, foghorn 4.7, rain 4.5, volcano 3.6, crossroads 3.6, pickle 3.5, fire 3.1. The other 90 drew in under 3 s.

## Waves

| Wave | Toys | Ends when |
|---|---|---|
| C1 | The Vistas series over 5 s | Each one passes, or Tom ruled on it |
| C2 | The other S and A toys over 5 s | The same |
| C3 | The rest over 5 s | The same |
| C4 | S, A and Vistas toys between 3 and 5 s | One recipe each, then stop |

Any other toy between 3 and 5 s is done: it passes. After A6, move a toy to the wave its new number asks for. Then make one bean per toy in C2 to C4; C1 has its beans now.

### Task C5: The closing run

**Files:** Create `docs/perf/runs/<date>-close-{1,2,3}.tsv` · Modify `docs/perf/SCOREBOARD.md`, `docs/plans/loading.md`, `docs/plans/preload-audit.md`, `README.md` here

- [ ] **Step 1: Three cold runs of every toy.** Ask Tom for a slot of about an hour. Take the median per toy.
- [ ] **Step 2: The scoreboard.** Run `tools/loadreport.mjs --base <the A6 run> --write`. Expected: no regression, and the two shares reach the bar.
- [ ] **Step 3: The leftovers.** List each toy over 5 s with its cause and the recipes tried. Tom rules on each one.
- [ ] **Step 4: Close the old plans.** Set `Status: done` in `loading.md` and `preload-audit.md`, with a link here. Ask Tom whether `stimming-bg6j` closes too.
- [ ] **Step 5: Commit** `Docs: the loads pass the bar (bean-id)`.

**Gate C:** the closing run, cold, three times. `README.md`, "Where this ends", holds the numbers.
