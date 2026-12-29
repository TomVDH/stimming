---
# stimming-xtjz
title: 'Car wash: the rinse washes the foam down the glass, not off all at once'
status: completed
type: bug
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T20:28:50Z
updated_at: 2026-12-24T20:30:18Z
parent: stimming-pgku
---

Tom, 2026-12-24: keep, next effect.

**Saw:** At 60 fps the foam faded over the whole pane at once in about two seconds, before the rinse water reached it.

**Cause:** In `SIM_FS` (`carwash/src/glass/shader.ts`) the rinse mist dissolved foam everywhere at 2.5 a second.

**Change:** The mist term is 0.3; heavy water strips at 9 (was 4). The foam now goes where the water hits it: a clear band opens at the top and moves down in about five seconds.

- [x] Tom picks it
- [x] The change, alone
- [x] A look in motion; Tom's verdict: keep (2026-12-24)
- [x] Toy doc: no line changes

## Summary of Changes

The rinse strips foam only under heavy water in `SIM_FS`. Tom kept it on 2026-12-24.
