---
# stimming-sjin
title: 'Car wash: shot: the pylon, the booth and the lamp pole meet the ground: footings, stains, weeds'
status: in-progress
type: task
priority: normal
tags:
    - visible
created_at: 2026-12-24T11:43:13Z
updated_at: 2026-12-25T10:38:24Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** The pylon legs, the booth and the lamp pole end on the concrete with no base.

**Change:** Add concrete footings, rust stains and dry weeds at each foot.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "Yes, real blocks")
- [x] The change, alone: a concrete block 0.6 m square and 0.28 m high stands at the lamp pole and at each pylon leg, with rust down its sides and its own shadow (`footings()` in `carwash/src/scene/lot.ts`, `outVis` in `outside.ts`). The booth has none. Stains on the ground and weeds are not built.
- [ ] A look in motion; Tom's verdict
- [ ] Toy doc updated

## Trial, 2026-12-25 (taken back)

Flat footings painted on the ground (a pale square pad, a joint, rust round the foot) under the lamp pole and the two pylon legs. From the lot shot they do not read: the view is at a grazing angle, and the pylon's feet stand in the dark. Not committed.

A footing that reads needs real shape: a concrete block about 0.25 m high at each foot, drawn with the other lot shapes in `carwash/src/scene/lot.ts`, with its shadow in `outVis`.

Looked in the app pane, 1211 x 908: the three blocks show at the feet. No console errors; tsc clean.
