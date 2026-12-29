---
# stimming-9avy
title: 'Car wash: Wax shows its mist in the lamp light'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:10Z
updated_at: 2026-12-25T08:08:33Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** At the Wax stop the view is a flat dark wall with beads. No mist reads.

**Change:** Make the wax mist catch the lamp so the station reads as a station.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

The mist is the toy's own (`uArchM`). `shared/fogvolume.js` holds a marched fog; check it before new mist code.

- [x] Tom picks it (2026-12-25: "Yes, wax mist")
- [x] The change, alone: the wax mist gives three times more of its arch light (`waxMist()` in `carwash/src/scene/stations.ts`, 0.05 to 0.15)
- [x] A look in motion; Tom's verdict: keep (2026-12-25)
- [x] Toy doc updated: no line names the mist's strength

## Seen in a real run, 2026-12-24

At 60 fps, from the rinse to the exit door (about 20 s), the glass shows only beads. Nothing on the glass reads as wax, spot rinse or air.

A trial did not help and is not in: wax spray that wets the glass in patches. Water on the glass does not show against the dark, out-of-focus tunnel. The wax needs something with its own colour or light. The look is Tom's choice.

## Look, 2026-12-25

At 60 fps, from the rinse to the wax: the air ahead of the wax arch is a pale grey-green haze, and the lamps glow in it. Six times was tried first and made a flat pale wall, so the value is three times. No console errors; tsc clean. `shared/fogvolume.js` was not used: the change is one number in the toy's own mist.

## Summary of Changes

The wax mist takes three times more of its arch light, so the air ahead of the wax arch reads as a haze with lamps in it.
