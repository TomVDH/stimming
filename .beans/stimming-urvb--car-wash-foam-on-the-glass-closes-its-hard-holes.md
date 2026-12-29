---
# stimming-urvb
title: 'Car wash: foam on the glass closes its hard holes'
status: completed
type: task
priority: normal
tags:
    - visible
    - toy:carwash
created_at: 2026-12-24T19:18:58Z
updated_at: 2026-12-24T19:25:13Z
parent: stimming-pgku
---

Tom, 2026-12-24: the effects on the windshield need a spruce-up; he picked the foam first.

**Saw:** In a run at 60 fps the foam left seven large holes with hard, angular edges. They stayed in place while the foam swirled.

**Change:** In `SIM_FS` (`carwash/src/glass/shader.ts`) a clump now spreads further and thins as it goes: the spread stops near depth 0.18, not 0.55. The glass fills to white, as the toy doc says for Tom's 2026-11-22 pick (`stimming-mnpv`). Three small holes were left in the check run.

- [x] Tom picks it
- [x] The change, alone
- [x] A look in motion; Tom's verdict: keep (2026-12-24)
- [x] Toy doc: no line changes, the Foam fall row stays true

## Summary of Changes

The foam's spread in `SIM_FS` reaches further and thins at its rim. Tom kept it on 2026-12-24.
