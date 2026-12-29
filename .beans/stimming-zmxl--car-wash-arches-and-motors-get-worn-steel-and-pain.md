---
# stimming-zmxl
title: 'Car wash: arches and motors get worn steel and paint that take the lamps'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:11Z
updated_at: 2026-12-25T10:59:53Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** The arches read as dark silhouettes. The galvanised pipe, the green motors and the belts do not show their material.

**Change:** Shade the arches and motors with the surface model the outside uses (`sfSet`, `sfShade`).

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

Tom, 2026-12-13 (first-wave answer 3): models and PBR on brushes and gantry.

- [x] Tom picks it (2026-12-25: "Arches and motors")
- [x] The change, alone: each arch's own lamp lights the side of its pipes that faces it, with a glint on bare zinc (`arches()` in `carwash/src/scene/stations.ts`). The arches stay flat cards; `sfSet` and `sfShade` are not used. Tom, 2026-12-25: keep; "motors next". Second change: the arch's lamp lights each motor's round case; the case is green paint chipped to rust with steel end caps; the belt is worn rubber.
- [x] A look in motion; Tom's verdict: keep, the pipes and the motors (2026-12-25)
- [x] Toy doc updated: the Inside line stays true

Looked in the app pane at the entry, Strange None: the Soak arch's top rail, spray bar and legs show as zinc pipe with rust at the joints; the next arch's rail shows warm. No console errors; tsc clean. Not looked at: the arches inside the wash, under water and foam.

Looked again from the entry: the mitter arch's motor shows as a green case with pale caps and some rust; it was a black box. No console errors; tsc clean. Not looked at: the motors on the brush and blower arches, and all of them from near.

## Summary of Changes

Each arch's lamp lights its own pipes, motors and belts, so the zinc, the green paint and the rust show. The arches stay flat cards; the outside's surface model is not used.
