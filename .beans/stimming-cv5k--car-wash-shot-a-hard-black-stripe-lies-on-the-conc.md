---
# stimming-cv5k
title: 'Car wash: shot: a hard black stripe lies on the concrete right of the car'
status: completed
type: bug
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:12Z
updated_at: 2026-12-25T08:53:40Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** A thin, sharp, dark line runs across the lot from under the car toward the lamp pole.

**Change:** Find what casts it (`outVis`). Soften it or remove it.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "Make it a grate")
- [x] The change, alone: the grate has paler steel bars over dark slots and a pale steel frame (the ground code in `carwash/src/scene/outside.ts`)
- [x] A look in motion; Tom's verdict: keep (2026-12-25)
- [x] Toy doc updated: no line names the grate

## Finding, 2026-12-25

The line runs from under the car's rear toward the lamp pole. A trial showed that the thin canopy posts do not cast it: with their shadows off, the line stays. A second trial (the car casts no shadow) was not seen, because the dev server reset its connections. Both trials are taken back; nothing is committed.

The second trial was seen after a retry: with the car's shadow off, the line stays. So no lot shadow of the posts or the car casts it. Probable cause, not proved: a joint between two concrete slabs (`joint` in the ground code of `carwash/src/scene/outside.ts`, 40 % darker than the slab), which shows more where the sodium lamp lights the ground. Next test: set the joint's darkness to zero and look.

## Cause found, 2026-12-25

Third trial (joints with no darkness): the line stays. Taken back.

The line is not a shadow. It is the drain grate across the lane: a dark barred strip 28 cm wide at z = -7.95, for x within 2.6 m (the ground code in `carwash/src/scene/outside.ts`, `abs(G.z + 7.95) < 0.14`). From the shot it is thin and dark, so it reads as a stripe.

**Change (Tom picks):** make it read as a grate (a pale steel frame round it and a glint on the bars), or make it shorter, or leave it.

Looked in the app pane, 874 x 1257: the black stripe is now a row of pale bars. The frame is too thin to see from the shot. tsc clean. The console errors seen are the dev server's connection resets.

## Summary of Changes

The stripe was the drain grate across the lane. It now has pale steel bars over dark slots and a steel frame.
