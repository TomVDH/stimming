---
# stimming-kgnb
title: 'Dépanneur: drifting powder and a hesitant turn through volumetric headlights'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-22T21:36:28Z
updated_at: 2026-12-22T22:06:08Z
parent: stimming-sayr
---

Tom wants the flying glints to swirl down and the passing car to hang, then swivel with properly scaled cones.

- [x] Replace ballistic launches with peeling, settling powder
- [x] Give the turn a pause and a natural steering correction
- [x] Set the lights to car scale and give each headlamp a cone in the fog
- [x] Verify with Film and update PR #217

- [x] Resolve the severe sustained slowdown in the live preview first. Compare Lively and Film.

At 984 x 684, Side street completed frames in 25.4 ms (Film) and 24.1 ms (Lively), medians of 60 frames. Browser callbacks also stopped for a second at a time with no render loop. Check active preview after the lighting change.

## Summary of Changes

Only settled facets glint. Powder curls below the lip. The passing car slows, swivels and corrects. Two lights match the tall car and light two cones in the snow. PR #217 carries the changes.

The embedded browser skipped animation callbacks for a second with the renderer stopped. A focused, visible stage now covers missed ticks through the same three.js driver. At 984 x 684 in Side street: 29.7 fps Film and 30.5 Lively over 400 WebGPU frames each, 23.3 fps over 240 WebGL2 Film frames. Checked shovel, audio, offstage stop, resume and all 59 tests.

NEXT: Tom checks the street, powder and passing car in PR #217.
