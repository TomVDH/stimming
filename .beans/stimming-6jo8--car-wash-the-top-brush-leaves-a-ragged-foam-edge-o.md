---
# stimming-6jo8
title: 'Car wash: the top brush leaves a ragged foam edge on the glass, not a straight line'
status: completed
type: bug
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T20:31:49Z
updated_at: 2026-12-24T20:45:47Z
parent: stimming-pgku
---

Tom, 2026-12-24: keep, next effect.

**Saw:** After the top brush left the glass, the foam it left ended in one straight horizontal line. The line stayed until the rinse.

**Cause:** In `SIM_FS` (`carwash/src/glass/shader.ts`) the brush band has two straight limits up the rake. I first took this line for the rinse curtain; it is the brush band.

**Change:** The band's limits move with noise across the glass (9 cm coarse, 3 cm fine). The foam edge is now a row of uneven peaks.

- [x] Tom picks it
- [x] The change, alone
- [x] A look in motion; Tom's verdict: keep (2026-12-24)
- [x] Toy doc: no line changes

## Summary of Changes

The brush band's limits move with noise in `SIM_FS`. Tom kept it on 2026-12-24.
