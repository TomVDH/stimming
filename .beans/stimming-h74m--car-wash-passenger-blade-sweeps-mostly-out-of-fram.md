---
# stimming-h74m
title: 'Car wash: passenger blade sweeps mostly out of frame on 16:9'
status: completed
type: bug
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:11Z
updated_at: 2026-12-25T06:23:50Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** Known issue in `docs/toys/carwash.md`. Seen again: the right blade leaves the frame at the right edge.

**Change:** Move the passenger pivot or its arc so the blade stays in the picture on 16:9.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-24: "Go to the wiper")
- [x] The change, alone: the passenger pivot moves from x 0.2 to x 0.04 in glass metres (`BLADES` in `carwash/src/place.ts`)
- [x] A look in motion; Tom's verdict: keep (2026-12-24)
- [x] Toy doc updated: the known issue line is gone

Looked at 1280 x 720 in a real run, one stroke through the foam: both fans are in the picture and meet in a tooth. No console errors; tsc clean. The stroke itself was not caught in stills. The glass's far right corner (x above 0.59) stays unwiped.

## Summary of Changes

The passenger pivot is at x 0.04 in glass metres, so its fan is in the picture on 16:9.
