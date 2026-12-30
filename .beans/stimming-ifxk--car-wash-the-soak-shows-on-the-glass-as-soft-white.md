---
# stimming-ifxk
title: 'Car wash: the Soak shows on the glass as soft white columns'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-25T06:25:57Z
updated_at: 2026-12-25T07:04:39Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane at 60 fps, Jump to Soak, then the run.

**Saw:** Under the Soak arch the glass shows two or three soft white columns with slow ripples across them, and a lamp bent into a kidney shape. The water reads as milky ribbons, not as jets that hit the glass and run off in thin streams. The cause is in the pane: the sheet's bend uses large, slow wobble (`bend` in `carwash/src/post/pane.ts`, the `soak` term), and the eye's focus is on the glass, so the spray behind is a blur.

**Change (Tom picks one):** finer water, many thin runs that bend the view in narrow streaks; or keep the look.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-24: "Yes, thin runs")
- [x] The change, alone: under the Soak the large wobble stays at its rest size and thin streams bend the view sideways (`bend` in `carwash/src/post/pane.ts`)
- [x] A look in motion; Tom's verdict: keep (2026-12-25)
- [x] Toy doc updated: no line names the bend

Looked at 60 fps, Jump to Soak: the view through the water breaks into narrow vertical streaks. The white columns are still there as shapes: they are the spray fans behind the glass, out of focus. No console errors; tsc clean. No doc line names the bend.

## Summary of Changes

Under the Soak, thin streams bend the view sideways; the large wobble stays at its rest size.
