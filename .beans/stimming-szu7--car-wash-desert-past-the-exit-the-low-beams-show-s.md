---
# stimming-szu7
title: 'Car wash: desert past the exit: the low beams show scrub, the road edge and the poles'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:13Z
updated_at: 2026-12-25T10:48:19Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** Past the exit the low beams light a bare, even patch. The rest is black to the horizon. The run ends on its dullest frame.

**Change:** Put desert in the beams: scrub, gravel, the road's edge, the nearest pole.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "Keep, next shot"; the last lot bean)
- [x] The change, alone: rough ground throws the low beams back, so the beams reach farther and show the scrub patches (`outFill()` in `carwash/src/scene/outside.ts`). No new scrub shapes; the road edge and the poles show from the starlight change (stimming-s5pb).
- [x] A look in motion; Tom's verdict: keep (2026-12-25)
- [x] Toy doc updated: no line is made false

Looked in the app pane after a Dev jump to Desert, Strange None: the lit ground runs to the middle distance with dark scrub patches in it. The pane's size changed between the two stills. No console errors; tsc clean.

## Summary of Changes

Rough ground throws the low beams back, so past the exit the beams reach the middle distance and show the scrub patches. Not built: new scrub shapes, gravel, a nearer pole.
