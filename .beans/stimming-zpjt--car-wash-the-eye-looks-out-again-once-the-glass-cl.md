---
# stimming-zpjt
title: 'Car wash: the eye looks out again once the glass clears after the brushes'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:10Z
updated_at: 2026-12-24T18:45:30Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** From the brushes to the exit the lens stays on the wet glass (`focus.k` in `run/stations.ts` follows the wet value). The tunnel behind is one soft brown smear for the whole second half of the run.

**Change:** Let the focus go back to the tunnel when only beads are left on the glass. Keep the focus on the glass under sheet water and foam.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-24)
- [x] The change, alone
- [x] A look in motion; Tom's verdict: keep it (2026-12-24)
- [x] Toy doc updated

## Notes

The wet window in `run/stations.ts` now ends at the rinse plus 0.4 m. It ended at the blower plus 1.7 m.
Seen in stills from the Rinse stop to the desert: the lamps are points on their posts and the wall panels have edges. The gain is small. The walls and the stations in this half are bare, so the half still reads as empty: see `stimming-vypn`, `stimming-l0ld`, `stimming-9avy`, `stimming-9un5`.
Tom's server is `python3 -m http.server`, with no rebuild. The bundle was rebuilt for Car wash alone.

## Summary of Changes

The eye stays on the glass from the soak to the rinse plus 0.4 m, then looks out. One line in `run/stations.ts`; the Lens row in the toy doc says the same. Tom, 2026-12-24: "Keep it".
