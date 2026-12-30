---
# stimming-a3xk
title: 'Car wash: shot: the horizon shows the ranges and the far towns'' glow'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:12Z
updated_at: 2026-12-25T09:02:45Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** The horizon is one flat black band. The far ranges and the glow of far towns from the doc do not read.

**Change:** Lift the far range with haze and place the town glow where the frame shows it.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "Keep, next shot"; Claude took this one)
- [x] The change, alone: night haze lifts the far range toward the sky's colour (`hills()` in `carwash/src/scene/outside.ts`). Tom, 2026-12-25: keep; "town glow next". Second change: the far towns' glow stands right of the building (az 0.7), narrower, brighter and taller, so the frame shows it (`skyCol()`).
- [x] A look in motion; Tom's verdict: keep, the range and the glow (2026-12-25)
- [x] Toy doc updated: the Sky line stays true

Looked in the app pane, 874 x 1257: the far range shows as a pale blue-grey ridge over the dark near hills, left and right of the building. tsc clean. Day (Strange) not looked at; the haze term is off by day.

Looked again, 874 x 1257: a low warm glow lies over the ridge between the building and the lamp pole. It sits in the lamp's glare. tsc clean.

## Summary of Changes

Night haze lifts the far range off the near hills. The far towns' glow stands right of the building, where the lot shot shows it.
