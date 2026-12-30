---
# stimming-rvgi
title: 'Car wash: shot: dust in the lamp cone reads as a cone of dust, not as orange stars'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:12Z
updated_at: 2026-12-25T08:42:48Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** Round the sodium lamp the dust is a wide field of equal orange dots with a hard edge. It reads as a second star field.

**Change:** Draw the dust as soft motes that are dense in the cone and fade out of it.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "The lot shots"; Claude took this one first)
- [x] The change, alone: the motes are dense in the cone, fade out of it, have soft edges and differ in size (`airGlow()` in `carwash/src/scene/stations.ts`)
- [x] A look in motion; Tom's verdict: keep (2026-12-25)
- [x] Toy doc updated: no line names the dust's look

Looked in the app pane, 896 x 846: the field of equal orange dots round the lamp is gone. A few faint motes show near the lamp head. No console errors seen; tsc clean.

## Summary of Changes

The dust under the sodium lamp is soft motes that are dense in the cone and fade out of it.
