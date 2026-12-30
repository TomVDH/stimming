---
# stimming-xoun
title: 'Car wash: pillar and header get trim: a chrome strip, a visor edge, a seam'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:12Z
updated_at: 2026-12-25T12:09:24Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** The left pillar and the header are flat brown and black slabs.

**Change:** Add the trim a fifties cabin has, lit by the same light as the dash.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

- [x] Tom picks it (2026-12-25: "Pillar and header trim")
- [x] The change, alone: a chrome strip runs along the header, lit by the light through the glass (`carwash/src/post/pane.ts`). The pillar has its strip already. The visor edge and the seam are not made.
- [x] A look in motion; Tom's verdict: keep the strip; close with the strip alone (2026-12-25)
- [x] Toy doc updated: no line is made false

Looked in the app pane under the foam, Strange None: a pale grey strip runs across the header above the glass. No console errors; tsc clean. Not looked at: the strip in the dark at the entry and past the exit.

Tom, 2026-12-25: keep the header strip; "visor edge next". Visor trial, taken back: two folded visors drawn above the strip. The frame shows only about 25 pixels of header above the strip at 1041 x 1056, so the visors show as a faint lighter band and do not read as visors. Not committed.

## Summary of Changes

A chrome strip runs along the header. The pillar had its strip already. The visor edge and the seam are not made: the frame has no room for them above the glass.
