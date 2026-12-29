---
# stimming-cb5z
title: 'Gas giant dive: canted probe interior, bounced light and simulated glass'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T06:52:04Z
updated_at: 2026-12-21T07:32:38Z
parent: stimming-xznd
---

Tom wants an experimental Dutch-angle probe interior, GI and the newer Rain on glass.
- [x] Connect shared simulated rain to the two native renderers
- [x] Reframe and relight the probe and its pressure glass
- [x] Check the dive, motion, performance and both renderers

Tom: sleeker window, less orange. Interior details are accents. A cold sealed bay keeps attention on the sky.

Tom: add a second light through a gobo; put the viewport on the right. Smaller rain, Dev scale and progressive cracks.
- [x] Verify the right-hand viewport, grille, small beads and outer laminate damage.

## Summary of Changes

The faceted port sits left of centre again. A single side slit projects the exterior light across the opposite liner. The shared gobo, reflection and four-bounce lighting follow the selected side. Both renderers use the shared simulated pane. Drop scale defaults to 0.34. Branches grow from fixed points on the outer fracture. Lean opens the view.

Build, toy TypeScript, five tests, menu and bundle syntax passed. In-app browser: WebGPU and GL, 1280 x 800, 375 x 812 and 812 x 375. Reduced motion held the pane and fog still. WebGPU at -20 km varied from 35 to 59 ms per forced draw on this machine.

Tom: Restore the previous window side. A slit beside the observer admits exterior light.
- [x] Restore the left framing and project the sky through one side slit.
- [x] Check both renderers, the side selector and narrow layouts.

NEXT: Tom to judge the slit in the green and violet decks. Keep frame profiling with stimming-1cs5.
