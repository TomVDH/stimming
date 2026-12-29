---
# stimming-5vd7
title: 'Planetarium: First light lands on the whole disc, framed as its photo'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-08T02:19:30Z
updated_at: 2026-12-14T20:10:07Z
parent: stimming-aenj
---


Tom, 2026-12-07: 'when first light concludes -- the full body is in view -- currently top and bottom are clipped off'.

Every First-light reference photo is a full disc with margin (board: .worktrees/_intro-ref/index.html). The posed hold and turnBack land at HOME = 0 (zoom.ts), where the disc spans about 1.3 of the open stage. Prior zoom beans (stimming-matz, -k40j, -84k9, -ebj6) only tuned that nearest stop.

Proposed rule: posed intros land at a whole-disc fit, a disc of about 0.9 of the open stage (about z = 1.09 by orbitScale), sized as in its photo, and keep that size through turnBack. Files: view/zoom.ts, view/rig.ts, view/firstlight.ts, main.ts.

- [x] Tom answers: 'stay at whole disc -- that is our standard from now on'
- [x] Every visit lands at the fit (Tom: 'our standard from now on')
- [x] Build: FIT_Z (disc 0.9 of the open stage) in zoom.ts; glideIn(ms, z); landOf() in firstlight.ts; boot, world switch, probe cut and reduced motion land there
- [x] Nearest stop 20 % closer (Tom: 'zoom into the planet surface a bit more -- maybe 20% more'): NEAR gains a third 1.2 step
- [x] Toy doc: Glide in
- [x] Committed and pushed

Note for the flight chat: its uncommitted moon flight in main.ts still sets z to HOME (0); it should land at landOf(id).
