---
# stimming-elf6
title: 'Car wash: Soak curtain at the far end stops repeating like a picket fence'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:11Z
updated_at: 2026-12-25T12:35:13Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** From the entry, the white band low at the far end is a row of equal white bars.

**Change:** Break the repeat: strips of unequal width, sway and gaps.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "Soak curtain")
- [x] The change, alone: the white bars are the mitter's cloth strips in the car's low beams, not the Soak curtain. Each strip has its own width and length and sways more (`mitters()` in `carwash/src/scene/stations.ts`).
- [x] A look in motion; Tom's verdict: keep (2026-12-25)
- [x] Toy doc updated: no line is made false

First try, taken back: the Soak nozzles got unequal fans; the bars did not change, because the Soak arch is off at the entry and has three fans a metre, not seven bars. Looked from the entry and at the mitters, Strange None: the row is uneven, with short strips and gaps; the strips on the glass at the mitters look as before. No carwash type errors; tsc reports one error in shared/opal-fx.ts, a file this bean does not touch.

## Summary of Changes

The mitter's cloth strips have unequal widths and lengths and sway more, so the row at the far end does not repeat. The Soak curtain is not changed.
