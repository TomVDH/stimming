---
# stimming-gys7
title: 'Wind farm: refine the offshore turbine scene and wind response'
status: completed
type: task
priority: normal
tags:
    - toy:windfarm
created_at: 2026-12-22T07:18:22Z
updated_at: 2026-12-22T07:51:21Z
---

Tom gives free rein within the Wind farm look and Signal Stim.

- [x] Inspect the running toy and previous direction.
- [x] Refine the farm and its response to play.
- [x] Check the build, interaction and framing.


- [x] Use the shared Water card’s Sea model from Flare stack (Tom).


## Summary of Changes

- Wind farm runs the Water card Sea bundle with its own night lighting and beacon reflections. Wind and storms drive the shared wave, foam and spray state. The Dev sheet has the Sea and Fog banks rows.
- Reframed Rows and Across, detailed the turbines, brought gusts forward and let each rotor leave its history in the fog. Fixed the low-quality pass and hold cancellation.
- Wind Farm built, type-checked and passed its wake tests. Viewed Rows and Across, the gust, high wind, hold and drag in the pane. The pane disconnected during the last landscape check; reduced motion, idle and audio need a final pass.
- Repo-wide build blocked by Dépanneur stair export. Root and Dépanneur type checks, gobo and query-flags tests fail outside Wind Farm.
