---
# stimming-9un5
title: 'Car wash: Blower shows its nozzle bar, and the air pushes the beads up the glass'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:10Z
updated_at: 2026-12-25T08:21:29Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** At the Blowers stop no machine reads: a lamp bloom and a brown wall. The beads do not visibly run from the air.

**Change:** Make the blower bar read through the glass and make the beads move with the air.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it
- [x] The change, alone: the blower bar (the beads are a second change, not made)
- [x] A look in motion; Tom's verdict: keep the duct (2026-12-25)
- [x] Toy doc updated

## Notes

2026-12-24, from `stimming-vypn`: the blower's top nozzle (`blower()` in `scene/stations.ts`) is a plain box, 0.27 m high and 3.6 m wide, in one flat grey-green. From the Rinse stop on it is the largest thing in the view ahead, and it reads as a flat band across the exit door. This bean carries the empty second half.

2026-12-24, the bar: `blower()` in `scene/stations.ts`. The plain box is now a round duct, 0.3 m across, green paint chipped to steel, flanged joints with rivets every 0.9 m, a narrow steel nozzle lip under it with the air slot, and the two bulbs of the blower arch as a glint along it. The side towers are as before. Looked at in the pane: Wax stop with clear glass, Blowers stop with clear and with default glass; no console errors. The pane was hidden, so the look is stills, not motion. Tom judges it. The beads moving with the air is not made yet.

## Summary of Changes

The blower shows its duct with a nozzle bar. The beads go up the glass under the air: that change is in stimming-w2rd.
