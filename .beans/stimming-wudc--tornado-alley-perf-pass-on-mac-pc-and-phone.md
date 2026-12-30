---
# stimming-wudc
title: 'Tornado alley: perf pass on Mac, PC and phone'
status: in-progress
type: task
priority: normal
tags:
    - toy:tornado
created_at: 2026-11-29T05:54:26Z
updated_at: 2026-12-27T07:19:21Z
parent: stimming-dwwg
---

Tom, 2026-11-28: "This and Tornado Alley are in need of major performance improvements". Slow on this Mac in the pane, on the RTX 3070 PC and on a phone or laptop. Follows stimming-2ftc.

Rules: one perf change at a time. Do not change the look unless Tom picks it. Tom judges each change live, in motion.

- [x] Time the frame by pass in the pane (M3 Pro)
- [ ] One change at a time; ms before and after here
- [ ] Tom checks each live

## Profile (2026-11-28, Apple M3 Pro, in-app pane)

Three F4.5, `?qa&tor=F4.5,F4.5,F4.5&glass=0&age=50`. Wall clock, each frame waited out with a pixel read, history on. At 1.8 MP: frame 69 to 73 ms, the storm pass 46 to 48 ms (about 65 %). The slow-frame ladder drops the canvas to 1,008 x 752 (0.76 MP): frame 41 ms, the pass 26 ms.

## Change 1: the storm pass at 0.35 of the frame, not 0.5

The history's jitter builds the detail back over a few frames. Changes the look: softer until it settles.

| Storm pass size | Frame 1.8 MP | Pass 1.8 MP |
|---|---|---|
| 0.5 | 69 to 73 | 48 |
| 0.4 | 58.6 | 32.4 |
| 0.35 | 54.4 to 54.7 | 28.4 |

At 0.76 MP: frame 41 to 30 ms, the pass 26 to 17 ms.

Tom, 2026-11-28: change 1 judged live, "Yes, commit it".

## Scene split (2026-11-28, M3 Pro, 1.8 MP, after change 1)

Each draw's program tagged; one group's draws skipped at a time; wall clock with a pixel read.

| Skipped | Frame ms |
|---|---|
| Nothing | 43 to 47 |
| The 18 object passes (farm, line, plain, cars, infra, debris, trees) | 26.6 |
| Ground and storm composite passes too | 26.6 |
| Vehicle meshes | about 2 less |

- The 18 object passes cost about 17 ms, about 38 % of the frame. No single one leads: each is about 1 ms, inside the noise alone.
- Why: each object pass is a full-screen draw, run once per layer it fills (two for each object pass, 36 draws). Each run computes all four layer outputs and keeps one (`passFS` in `shared/environment.js`). On Apple's tiled GPU each blended full-screen draw also loads and stores its target.
- Lever: one draw per pass that writes every layer it fills at once (multiple render targets). It halves the object draws and their shader work. Expected: about 8 ms. Look-neutral. Tornado alley is the only toy with layer passes. The change is in `shared/environment.js`: its own bean and Tom's yes first.

## Fault and fix (2026-11-29)

The farm and plain boxes (stimming-3p2g) stalled the live loop: the probe's read-back blocked 20 to 470 ms a time. Boxes are off again. Lesson: time the free loop, not only frames forced one by one.

Tom's real setup differs from the QA runs: quality High, wet glass on, tube funnels, lens 50. There the toy runs at about 68 ms a frame (15 fps) at 1.8 MP on the M3 Pro. Tom, 2026-11-29: "Can we get a better deep assesment on how the performance, rendering and quality can be improved here".

A far-bake slice every second frame was timed (mean of 16 frames, three rounds): every frame 55.2 / 58.1 / 56.0 ms, every second 47.9 / 61.5 / 50.5 ms, every fourth 52.0 / 49.7 / 49.8 ms. About 5 ms, noisy. Not kept; not judged.

## Cheap faults (Tom, 2026-11-29: "fix the cheap Tornado faults now")

The list is F1 to F8 in docs/plans/render-assessment.md. One commit a fault.

- F2: the Shells funnel compiles again. `uGod` sat under `#ifdef TUBE`; the post step of both programs reads it. Seen live with `?funnel=shells`: two funnels draw.

- F1: the storm's sub-pixel jitter uses the R2 sequence. The old pair (0.618, 0.382) sums to 1, so every offset had y = -x. Checked by number: old max |x + y| is 0.000 over 16 frames, new 0.805. The picture draws as before; Tom judges the edges live.
- Correction: the free-loop frame times of this night (68 to 82 ms) were read while the in-app pane was hidden. A hidden pane throttles the frame clock (bursts, gaps of about 1 s). Those readings are void. The box probe's stall stands: it was timed inside the call (20 to 470 ms per `getBufferSubData`).

- F5: the vehicle renderer makes, clears and reads no target without a live vehicle (144 MB at 1.8 MP, 4 clears a frame). A group with no vehicle reads as the blank. Checked with the pickup run under a held clock: far at 247 m and 90 m, near at 36 m, past the eye, chasers out to 1.8 km; each draws, no picture stays behind, no GL error.

- F8: the near ears' loop. An ear lies at most 1.283 x aspect metres to the side (1.056 from its spread, 0.227 from the yaw); the road's gap reaches 2.8 m. Under aspect 2.18 none can draw, so the loop returns at once (test at 2.15). Over it, the tip's screen test runs before the gust's noise; the tip's height takes no lean, so the picture is the same. At aspect 2.54 the scene compiles and draws. The ears show for almost no viewer; Tom decides if they come back.
- F7 (wires) is not cheap: the height test needs the sway's result. F6 (pane copy) is left: shared runner, glass is on in Tom's setup. F3 and F4 wait for Tom's yes on shared/environment.js.

- F3, F4: fixed through `on` rules (stimming-oasg). Idle, 10 of the 37 layer draws skip.

## The bench (Tom, 2026-11-29: "Yes, build it")

`tornado/?bench` (bench.js, benchmode.js). Default settings: stored ones are neither read nor written. 1.5 MP, three F4.5 at 50 s, clock held, 30 forced frames a part with a one-pixel read. Parts switch through `benchOff` and `benchRes` in main.js. First run, M3 Pro, ms median:

| Part | ms | vs base |
|---|---|---|
| All | 42.6 | |
| No storm draw | 21.1 | -21.5 |
| No far-bake slice | 32.0 | -10.6 |
| No object passes | 28.1 | -14.5 |
| No ground pass | 38.9 | -3.7 |
| Storm at 0.25 / 0.50 | 26.8 / 56.5 | -15.8 / +13.9 |
| Shells funnel | 39.8 | -2.8 |
| Lens 50 mm | 52.4 | +9.8 |
| Glass on | 42.5 | -0.1 |
| All again | 50.6 | +8.0: the machine was busy |

Still to do: run it on the PC and a phone.

## Dev pane baseline, 2026-12-26

- [x] Open the current build and check the M3 Pro baseline before the look and shared FX pass.

At 1.50 MP with three F4.5 funnels, the two bench runs drifted from 216.7 to 45.5 ms and 57.8 to 82.2 ms. In the second run, skipping the storm gave 22.7 ms and skipping the objects gave 32.1 ms. Treat these as leads only. No reliable per-pass savings yet.

Tom chose performance first, with Gas giant dive as the reference.

## Gas giant dive reference: far view strips

- [x] Test contiguous vertical strips against interleaved rows in the same running build. Hold the storm at three F4.5, 1.50 MP, 35 mm, glass off.
- [x] Limit both draws to the strip. Check whole and partial updates, odd widths and motion.
- [x] Tom checked the slower distant clouds live: "good".

M3 Pro, 80 frames each, alternating runs of eight. Median in ms, original rows / vertical strips: far pass alone 6.2 / 5.8, entire storm 23.1 / 23.2. No material overall speedup at eight. Fixed clock: no difference in the far image. Full vs strips identical for Tube at four sizes and Shells at one, including odd widths. The scissor releases before the live draw.

Tom: try slower updates, keeping fast refresh for the opening build and camera moves.
- [x] Time longer cycles with the same near pass and resolution. Check the blend and the change back to fast refresh.

## Trial result

Use one snapshot of the weather, time and camera per distant view. Crop both draws to one vertical strip. The nearby storm and funnels still draw every frame. The full view refreshes over 24 frames, or eight during the opening and Rise. A new size gets a complete view first.

M3 Pro, three F4.5, 1469 x 1021, storm 514 x 357, alternating blocks of eight, 96 samples per path. Medians in ms, original rows / slower strips: distant pass 10.0 / 7.0, total storm 33.0 / 26.8. Held scene, identical distant pixels. Timings vary with GPU load. Live under load: 68 frames in 3.23 s with three funnels at 525 x 420 storm size. Target 30 fps still open.

Checked full vs 24 strips with time advancing on Tube and Shells. No difference. Verified eight frames during Rise and opening, 24 after, no crop on nearby draws, no GL errors. Build and Tornado type check passed. Site check failed in unrelated shared/system-*.js and shaderbench/scenes/throughgl.ts.

## Object layers (stimming-1oak)

Tom approved the shared runner change. The frame matches. At 1.50 MP with three F4.5 funnels, object draws fell from 26 to 13. Two paired runs gave 112.7 to 85.7 ms and 77.0 to 51.4 ms for the entire frame. The pane throttled animation callbacks to one per second. No live rate from this check.

## After the storm base (PR #249)

- [x] Separate missed animation callbacks from slow frames on the approved sky.

M3 Pro, three F4.5 funnels, glass off, 35 mm. In the visible but unfocused pane, the browser gave five animation callbacks in 5.07 s with rendering stopped. A 20 ms interval ran 253 times. The same one-second gaps appeared during playback. The detail watch ignores gaps over 500 ms, so it stayed on High.

At 1926 x 1640 the median was 43.9 ms for 45 frames with a moving clock and one-pixel sync. Timed draws outside the animation loop, targeting 30 fps: at 1.8 MP, 107 of 138 missed 33.3 ms (median 35.8, p95 40.5 ms). At 1.5 MP two runs missed 71 of 142 and 61 of 143. At 1.2 MP, 19 of 173 missed (median 29.7, p95 33.8 ms). No GL errors. These are render timings, not a live frame rate. No settings changed.

NEXT: Tom checks the shorter loop in motion. Sustained 30 fps stays open. Measure the complete scene on an idle Mac and compare the PC and phone before any quality choice.

Tom approved another pass on the storm renderer at the same resolution.

- [x] Time the live march and its other passes.
- [x] Compare candidate changes against the approved pixels and timing.

## After the approved rim (PR #250)

At 1610 x 1118 with three F4.5 funnels, 35 mm and glass off, the storm drew at 564 x 391. Medians over 18 frames in ms: far march 2.8, far composite 1.0, live march 21.3, live composite 3.2. Each draw waited for a pixel from its own target. These include the read stalls. The complete storm with those stalls took 29.5 ms. Do not divide the time of repeated identical draws: the GPU can drop overwritten work.

The QA sync timer let history expire and read only the storm target even for a whole frame. Both timers now refresh the live clock for every draw and restore the prior hold. A frame read waits for the canvas. A storm read waits for the storm target.

On this Mac, back-to-back GPU queries returned 68 to 162 ms for a single storm. With one outstanding query, the same helper returned 19 to 31 ms, median 25.2. Readback median 27.6. All six timed draws plus warm-up used one far and one live march, for the storm and the frame alike. The missing-extension path leaves the hold alone. Build, types and GL passed.

## Shorter cloud loop (2026-12-27)

Start at the first visible deck layer and stop at the last visible whirl. Their weights are already in descending order. The shader samples the same layers in the same order. No resolution, history, lighting or cache cadence change. Reusing wall heights changed some raw samples, so that trial stays out.

The old and new layer lists matched on 105 ordered pairs around the cutoffs. Raw march pixels matched on both funnel modes at 1610 x 1118, phone layouts and an odd size with no funnel. Final frames matched at 1600 x 980 with three F4.5 funnels and at F2 at 19:45. No GL errors. Build, Tornado types and 174 focused tests passed.

M3 Pro, 1610 x 1118, storm 564 x 391, 35 mm, glass off. Within each pair keep the simulation time and jitter fixed. Alternate which goes first. Median GPU query in ms with three F4.5: storm 31.07 to 28.45 (46 of 72 pairs faster; p95 39.34 to 39.74). One funnel 18.37 to 17.42, no funnel 11.75 to 10.05 (36 pairs each). Separate readback run, three funnels: storm 32.3 to 31.7 (72 pairs), frame 56.4 to 50.6 (40 pairs). System load varied. These timings do not predict a live frame rate.

In the pane with three F4.5 and the pixel ratio held at 2 for this check, 156 frames in 10.006 s and 154 in 10.002 s. The automatic drop to 789 x 543 reached 275 in 8.025 s. Tom wants resolution preserved. Neither the pixel ratio nor the detail watch changes in the toy.
