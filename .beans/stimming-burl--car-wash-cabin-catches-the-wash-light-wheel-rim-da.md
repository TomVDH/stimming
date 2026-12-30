---
# stimming-burl
title: 'Car wash: cabin catches the wash light: wheel rim, dash top and pillar; today the lower third is black'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:11Z
updated_at: 2026-12-25T11:04:29Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** The lower third of the frame is black. The wheel is a faint shape and the dash top does not show the lamps that pass over it.

**Change:** Let the passing lamps and the foam's white light fall on the wheel rim, the dash top and the pillar.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

The near-black dash with soft instrument spill is from `stimming-sii3` (2026-12-20). Ask Tom before the dash gets brighter. Tom, 2026-12-13 (first-wave answer 1): interior first: dashboard, seats, wet glass from inside.

- [x] Tom picks it (2026-12-25: "Keep, the cabin next")
- [x] The change, alone: the wheel and the binnacle take five times the wash light (`cockpit()` call in `carwash/src/post/pane.ts`). The dash top and the pillar are not changed: the near-black dash is a look Tom approved (stimming-sii3).
- [x] A look in motion; Tom's verdict: keep; the dash stays dark (2026-12-25)
- [x] Toy doc updated: no line is made false

Looked in the app pane under the foam, Strange None: the wheel rim shows as a ring with a highlight on its top; the binnacle's chrome and the radio trim show. The dash top is as dark as before. No console errors; tsc clean. Not looked at: the cabin at the entry, in the rinse and past the exit.

## Summary of Changes

The wheel and the binnacle take five times the wash light. The dash top stays near black on Tom's word. The pillar is not changed.
