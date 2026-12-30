---
# stimming-677x
title: 'Car wash: shot: the sedan gets a smoother body and real chrome and glass'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:13Z
updated_at: 2026-12-25T10:42:31Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** The car in the shot shows flat facets and plain windows. It is the centre of the frame.

**Change:** Refine the SDF body and its materials: the clear coat, chrome bumper and trim, glass that shows the canopy bulbs.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

The car is the toy's own SDF. `shared/vehicles/` is three.js and cannot draw in this raw WebGL2 pass, so this is not a copy.

- [x] Tom picks it (2026-12-25: "Keep, next shot"; Claude took this one)
- [x] The change, alone: the clear coat mirrors the scene at every angle, not only at the edges (`carBody()` in `carwash/src/scene/lot.ts`). The body's shape, the chrome and the glass are not changed.
- [x] A look in motion; Tom's verdict: keep (2026-12-25)
- [x] Toy doc updated: no line is made false

Looked in the app pane, 1211 x 908, Black paint: the flank is no longer a flat black slab. The door lines and the body's shape show, and the paint reads as a dark gloss. The other three paints were not looked at. tsc clean.

## Summary of Changes

The clear coat mirrors the scene at every angle, so the flank shows its shape. Not changed: the body's shape, the chrome, the glass.
