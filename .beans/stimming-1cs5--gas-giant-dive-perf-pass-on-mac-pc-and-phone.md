---
# stimming-1cs5
title: 'Gas giant dive: perf pass on Mac, PC and phone'
status: in-progress
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-11-29T05:06:21Z
updated_at: 2026-12-22T01:00:42Z
parent: stimming-xznd
---

Tom, 2026-11-28: "This and Tornado Alley are in need of major performance improvements". Slow on this Mac in the pane, on the RTX 3070 PC and on a phone or laptop.

Rules: one perf change at a time. Do not change the look. Tom judges each change live, in motion.

- [x] Time the frame by pass in the pane
- [x] Rank the levers
- [ ] One change at a time; ms before and after here
- [ ] Tom checks each live

## Profile (2026-11-28, Apple M3 Pro, in-app pane, 1,512 x 1,128)

`__gg.bench`, medians. Bake ready, eye still: 14 to 16 ms at -20 km. Diving (bake off): 27 ms at -20 km.

| Depth km | Frame ms |
|---|---|
| 260 (orbit) | 7 to 12 |
| 30 / 10 | 18 to 28 |
| -20 (upper void) | 27 diving, 14 baked |
| -57 / -80 / -120 | 23 to 40 / 15 / 13 to 17 |
| -200 / -300 / -400 / -520 | 26 to 29 / 15 to 21 / 21 to 25 / 12 |

Split at -20 km, diving: the march about 18.5 ms (full size costs 82 ms), the rest about 8 ms. Half the steps saves 2 ms; no twisters 2.5 ms; no cabin 1 ms. The march's cost follows its pixels, not its steps.

The far bake's build was the worst hitch: 24 frames of 35 to 103 ms after each stop.

## Change 1: the bake builds 2 strips a frame, not 6

Before: 24 frames, median 52 ms, max 103 ms. After: 72 frames, median 37 ms, max 60 ms. The picture does not change; the far bake arrives in about 1.2 s, not 0.4 s.

## Levers next, biggest first

1. The march while diving: a smaller march size while moving; the history sharpens it when still. Changes the look in motion.
2. The full-size passes (history, composite, cabin, bloom): about 8 ms at 1.7 MP.
3. The per-sample light (light taps, shafts) in the march.

Tom, 2026-11-28: change 1 judged live, "Yes, commit it".

## S tier (Tom, 2026-11-28)

"this is also an S tier toy -- so it can have more usage of space". The budget is up to 10 MB; the toy is 232 KB now. Space buys bakes: shipped volumes and GPU-side caches that replace live noise.

Each lit march sample reads the density 5 times: once, then 4 light taps (`lightOD`). A baked light volume round the eye, renewed in slices, makes the 4 taps one read.

## Change 2 tried: a baked light volume (2026-11-28, not kept)

The march's last three light taps baked into two R16F volumes round the eye (320 x 320 x 96 km, 2 km by 1 km a texel, 9.8 MB), renewed 2 to 6 layers a frame. Diving frame, bake off, ms, live taps / volume / volume with its bake:

| km | Live | Volume | With bake |
|---|---|---|---|
| 10 | 29.0 | 30.0 | 24.7 |
| -20 | 31.8 | 33.2 | 34.5 |
| -57 | 37.8 | 34.4 | 36.2 |
| -80 | 13.6 | 11.3 | 10.4 |
| -120 | 18.8 | 17.4 | 20.0 |
| -200 | 32.7 | 30.4 | 30.3 |

At most 10 to 15 % in the decks, nothing in the voids, and the bake eats it back. The light taps are not the main cost. Reverted. The march's cost follows its pixels; the clear-gas steps (haze, god rays) are the next suspect.

## Change 3: a smaller march in dives (2026-11-28)

Tom: "Smaller march in dives". While the capsule moves, the march runs at 0.7 of its half size (0.35 of the screen, about half the pixels); still, it returns to half size and the history sharpens it. Dev "Full size" and the slow-frame rungs keep their own size. Same build, bake off, ms, still size / dive size:

| km | Half | Dive |
|---|---|---|
| 10 | 12.9 | 9.2 |
| -20 | 23.0 | 14.8 |
| -57 | 22.4 | 13.6 |
| -200 | 20.5 | 13.9 |
| -400 | 16.6 | 12.0 |

Tom, 2026-11-28: change 3 judged live, "Yes, commit it".

## The bench (Tom, 2026-11-29: "Yes, build it")

`gasgiant/?bench` (bench.js, benchmode.js). Default settings, 1.5 MP, every zone linked first, 30 forced frames a part. First run, M3 Pro, ms median: dive at -20 km 22.7; no twisters 17.2; no cabin 18.8; half-size march with no bake 30.9; full-size 88.5; still with the bake rolling 28.1, not rolling 20.8. Dives: 10 km 15.4, -57 km 23.2, -80 km 13.0, -120 km 16.4, -200 km 21.3, -300 km 21.8, -400 km 19.6, -520 km 13.5. The -20 km dive again: 17.2, so the first rows ran on a busy machine.

Still to do: run it on the PC and a phone. The assessment is docs/plans/render-assessment.md.

Gas Giant WebGPU branch (stimming-z5ac): Albedo runs shared/clouddeck.ts, whereas the Clouds card in the Albedo scene runs shared/clouddeck-tsl.ts. See 18e2332cf for directional history reprojection and independent jitter. Gas Giant has curved shells, moving belts, density in four altitude zones and separate far cubes. Use the same view reprojection principle on its history; the flat shared deck cannot replace those shells. Measure WebGPU with ?qa and await __gg.gpuBench(n); ?bench still measures WebGL2.

## WebGPU spot checks, 3db661d14

In-app pane, 2050 × 1818, rung 0, ?qa&gpu, __gg.gpuBench, diving at fixed altitude with v=3. First pass: median of three 10-frame means after four warmup frames. Reverse pass: 16 frames after warmup. Results in ms per frame (forward / reverse): +42 30.6 / 29.8, −32 25.1 / 23.0, −150 65.4 / 64.5, −159 56.5 / 54.8, −180 27.1 / 25.8. Reverse: −140 46.6, −130 24.1. Timings include queue waits. All 10 depth and storm tests passed.

NEXT: Isolate the Veil cost around −150 km before changing rendering.

## Detail: Low, Standard, High (2026-12-23)

Tom: "performance has once again become an issue -- does this toy offer three level settigns step -- all s tier vistas ought to have this". The toy had the site's Quality row, with Standard and High only. Star Chart's Detail row replaces it.

Diving, `gpuBench`, 1440 x 900 at ratio 2, M3 Pro with a shared GPU, so rough. ms at -20 / -200 km, two rounds each:

| Setting | ms |
|---|---|
| Clouds pinned at full size in Dev (Tom's stored value) | 205 / 147, one round |
| Low, before its smaller moving clouds | 21 to 33 / 17 |
| Standard | 28 / 22 |
| High | 56 / 38 |

Low was close to Standard: both marched about 150,000 to 180,000 rays on the move. Low now marches about 70,000. That change has no clean timing: the GPU was busy.

- [x] The Detail row; a pick clears the Dev size pins
- [ ] Tom checks Low, Standard and High live
- [ ] The slow-frame step does not run under Film
