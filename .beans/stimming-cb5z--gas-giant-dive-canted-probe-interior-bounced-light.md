---
# stimming-cb5z
title: 'Gas giant dive: canted probe interior, bounced light and simulated glass'
status: completed
type: task
priority: normal
created_at: 2026-12-21T06:52:04Z
updated_at: 2026-12-21T07:23:44Z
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

A faceted right-corner port and four diffuse bounces replace the old wall. A second light projects the shared gobo through seven vanes. Both renderers use the shared simulated pane. Drop scale defaults to 0.34. Branches grow from fixed points on the outer fracture. Lean opens the view.

Build, toy TypeScript, five tests, menu and bundle syntax passed. In-app browser: WebGPU and GL, 1280 x 800, 375 x 812 and 812 x 375. Reduced motion held the pane and fog still. WebGPU at -20 km varied from 35 to 59 ms per forced draw on this machine.

NEXT: Tom to judge the right-hand view at -20 and -340 km. Keep frame profiling with stimming-1cs5.
