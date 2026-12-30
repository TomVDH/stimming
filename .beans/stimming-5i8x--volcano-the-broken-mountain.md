---
# stimming-5i8x
title: 'Volcano: the broken mountain'
status: completed
type: task
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-25T11:42:52Z
updated_at: 2026-12-25T11:53:08Z
parent: stimming-xexs
---

Step 2 of docs/plans/volcano-krakatoa.md. Tom, 2026-12-25: 'Yes, next: break it'.

- [x] A baked broken mountain: an open hollow down the scar, two horns, layered walls, rubble below; at most 300 KB
- [x] At full dread the hold that reaches 12 s breaks it, in the flash; no slide yet
- [x] Bombs, lava and dust know the new ground; the vent and its ash come from the hollow's floor
- [x] The floor glows and dies down slowly
- [x] Reset and a new visit bring the old mountain back
- [x] It loads only when the dread is high; frame cost measured
- [x] Seen; tests pass; docs true
- [x] Tom's look: 'Yes, next: the slide' (2026-12-25)

## State, 2026-12-25

`dev/break.mjs` shapes it from `cone.bin` in about a second; `broken.bin` is 73 KB. `broken.js` loads it when the dread passes 0.6 (1.4 s on the shared computer, in slices), makes a second ash box of the usual size from the new vent down, and swaps all of it in one frame, under the flash. While the mountain strains at full dread, the vent chokes and the old column falls out, so no ash jumps.

Fixed on the way: a bright day went mauve half way to full dread; blue now leaves first.

Cost: the scene pass takes the same time with and without the broken ground (1.2 ms, lower quartile; the medians were noisy). Seen in stills at 1, 12, 20, 45, 60, 90, 140, 150 and 160 s; evening, day and night; the real trigger and Reset were run in the page. Not in motion.

## Summary of Changes

A baked broken mountain (`broken.bin`, `dev/break.mjs`) takes the old one's place at full dread; the vent, ash, lava, bombs and dust move to it (`broken.js`).
