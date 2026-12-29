---
# stimming-ykc6
title: 'Car wash: foam left after the brushes is softer; today it reads as white confetti'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T11:43:11Z
updated_at: 2026-12-24T19:29:09Z
parent: stimming-pgku
---

Seen 2026-12-24 in the app pane, 1024 x 768, Standard quality, `?dev`.

**Saw:** After the brushes the glass holds hard white dashes and a sharp cell net.

**Change:** Soften the leftover foam: thinner film, fewer hard flecks, edges that drain.

| Visible | Touches `shared/` or the menu | Copy of a shared effect |
|---|---|---|
| yes | no | no |

The foam fall and the clumps are a look Tom picked (2026-11-22, `stimming-mnpv`). This bean changes only the leftover film after the brushes. Ask before the edit.

- [x] Tom picks it
- [x] The change, alone
- [x] A look in motion; Tom's verdict: keep (2026-12-24)
- [x] Toy doc: no line changes

## Notes

2026-12-24: Tom kept the foam fill and asked for the next effect. Seen at 60 fps: the thin foam showed white dashes and a cell net with green and magenta fringes, already before the brushes.

Change, in `PANE_FS` (`carwash/src/post/pane.ts`): the lace covers 0.55 of the glass under it, not 0.85. The soap film's hue turns slowly across the film (0.2 of the old rate, a 9 per metre noise, not 45), at half the colour and about 0.6 of the strength. Looked at in a run at 60 fps: no colour speckle; the lace is still there, fainter. Tom judges it.

## Summary of Changes

Fainter lace and a slow, weak film hue in `PANE_FS`. Tom kept it on 2026-12-24.
