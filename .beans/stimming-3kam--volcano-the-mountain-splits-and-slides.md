---
# stimming-3kam
title: 'Volcano: the mountain splits and slides'
status: completed
type: task
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-25T11:53:08Z
updated_at: 2026-12-25T12:09:50Z
parent: stimming-xexs
---

Step 3 of docs/plans/volcano-krakatoa.md. Tom, 2026-12-25: 'Yes, next: the slide'.

- [x] The crack opens down the scar, with fire in it
- [x] The front half parts into slabs; the lowest goes first, the summit last; each slides at up to 80 m/s
- [x] The rubble grows where the slide arrives
- [x] A wall of dust runs with it, stands, and thins away
- [x] A second, greater blast at 7 s, from the sunk vent; two flashes, no more
- [x] Reduced motion: no slide, as in step 2
- [x] Seen second by second; frame cost measured; tests pass; docs true
- [x] Tom's look: 'Yes, next: giant ash' (2026-12-25)

## State, 2026-12-25

The new ground lies under the slabs from the start. A slab is the rock between the two grounds: the vertex shader looks back up its way and lays it on the new ground (`slideBy()`), so the split and the slide need no more files. Four blocks times two sides of the scar.

Cost, lower quartile, at rest, 20 s and 40 s: scene 1.3, 1.2, 1.2 ms; depth 0.6, 0.6, 0.5; clouds 0.9, 1.1, 1.3.

The first 10 s ran in the page from the real hold at 60 fps: one white flash, two blasts. The rest is seen in stills up to 95 s, evening and day. Reduced motion's way was run by hand in the page: the flash shows it broken, with the dust standing.

## Summary of Changes

The front half parts along the scar and slides in slabs under a wall of dust (`slide.js`); the great blast comes at 7 s.
