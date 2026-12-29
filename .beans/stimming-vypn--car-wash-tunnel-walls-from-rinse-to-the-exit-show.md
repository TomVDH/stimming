---
# stimming-vypn
title: 'Car wash: tunnel walls from Rinse to the exit show block, pipes and signs'
status: scrapped
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:10Z
updated_at: 2026-12-24T19:00:08Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** The first half of the tunnel has signs (SOAK, SUDS) and arches that read. The second half reads as flat horizontal bands.

**Change:** Give the second half the same worn detail as the first: block courses, pipe runs, one hand-painted sign per station.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [ ] Tom picks it
- [ ] The change, alone
- [ ] A look in motion; Tom's verdict
- [ ] Toy doc updated

## Reasons for Scrapping

The fault this bean names does not exist. 2026-12-24, before any edit:
- `wall()` in `scene/tunnel.ts` already draws block courses, the two-tone paint, the pipe on brackets, rust and damp along the whole tunnel. Each arch already carries its painted sign (`arches()` in `scene/stations.ts`).
- A still at the Wax stop with the pane's drops and condensation at 0 shows what the bands are. The exit door is 4.1 m wide in a 4.6 m tunnel, so the view ahead is the door, not the walls: the end wall's rim, the night, the blower's nozzle box as one flat grey-green band, and the lit ground outside. The walls are two thin strips at the frame's edges.
- The sign boards hang at 2.28 m to 2.58 m. From the seat they leave the top of the glass about 4 m before each arch, so the second half shows none.

No code changed. The work moves to `stimming-9un5` (the blower) and `stimming-szu7` (the desert past the exit).
