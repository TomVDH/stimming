---
# stimming-xtjz
title: 'Car wash: the rinse washes the foam down the glass, not off all at once'
status: in-progress
type: bug
tags:
    - visible
created_at: 2026-12-24T20:28:50Z
updated_at: 2026-12-24T20:28:50Z
parent: stimming-pgku
---

Tom, 2026-12-24: keep, next effect.

**Saw:** At 60 fps the foam faded over the whole pane at once in about two seconds, before the rinse water reached it.

**Cause:** In `SIM_FS` (`carwash/src/glass/shader.ts`) the rinse mist dissolved foam everywhere at 2.5 a second.

**Change:** The mist term is 0.3; heavy water strips at 9 (was 4). The foam now goes where the water hits it: a clear band opens at the top and moves down in about five seconds.

- [x] Tom picks it
- [x] The change, alone
- [ ] A look in motion; Tom's verdict
- [x] Toy doc: no line changes
