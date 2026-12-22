---
# stimming-kgnb
title: 'Dépanneur: drifting powder and a hesitant turn through volumetric headlights'
status: in-progress
type: task
priority: normal
created_at: 2026-12-22T21:36:28Z
updated_at: 2026-12-22T21:57:39Z
parent: stimming-sayr
---

Tom wants the flying glints to swirl down and the passing car to hang, then swivel with properly scaled cones.

- [x] Replace ballistic launches with peeling, settling powder
- [ ] Give the turn a pause and a natural steering correction
- [x] Set the lights to car scale and give each headlamp a cone in the fog
- [ ] Verify with Film and update PR #217

- [ ] Resolve the severe sustained slowdown in the live preview first. Compare Lively and Film.

At 984 x 684, Side street completed frames in 25.4 ms (Film) and 24.1 ms (Lively), medians of 60 frames. Browser callbacks also stopped for a second at a time with no render loop. Check active preview after the lighting change.
