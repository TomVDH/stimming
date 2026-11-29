---
# stimming-1cs5
title: 'Gas giant dive: perf pass on Mac, PC and phone'
status: in-progress
type: task
priority: normal
created_at: 2026-11-29T05:06:21Z
updated_at: 2026-11-29T05:11:08Z
parent: stimming-vxno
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
