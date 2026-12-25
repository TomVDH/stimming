---
# stimming-cv5k
title: 'Car wash: shot: a hard black stripe lies on the concrete right of the car'
status: todo
type: bug
priority: normal
tags:
    - visible
created_at: 2026-12-24T11:43:12Z
updated_at: 2026-12-25T08:45:55Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** A thin, sharp, dark line runs across the lot from under the car toward the lamp pole.

**Change:** Find what casts it (`outVis`). Soften it or remove it.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [ ] Tom picks it
- [ ] The change, alone
- [ ] A look in motion; Tom's verdict
- [ ] Toy doc updated

## Finding, 2026-12-25

The line runs from under the car's rear toward the lamp pole. A trial showed that the thin canopy posts do not cast it: with their shadows off, the line stays. A second trial (the car casts no shadow) was not seen, because the dev server reset its connections. Both trials are taken back; nothing is committed.

The second trial was seen after a retry: with the car's shadow off, the line stays. So no lot shadow of the posts or the car casts it. Probable cause, not proved: a joint between two concrete slabs (`joint` in the ground code of `carwash/src/scene/outside.ts`, 40 % darker than the slab), which shows more where the sodium lamp lights the ground. Next test: set the joint's darkness to zero and look.
