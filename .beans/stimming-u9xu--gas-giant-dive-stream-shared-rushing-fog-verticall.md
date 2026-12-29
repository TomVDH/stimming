---
# stimming-u9xu
title: 'Gas giant dive: stream shared rushing fog vertically past the pane'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T05:29:00Z
updated_at: 2026-12-21T05:35:09Z
parent: stimming-iyp7
---

Tom wants vertical Rushing fog in front of the rain on glass.
- [x] Replace the local near fog with the shared march
- [x] Connect the window, descent and Dev controls on both renderers
- [x] Check the view, motion and rendering costs

## Summary of Changes

Replaced the copied near fog with shared Rushing fog in the cabin pass. The flow follows the vertical pane axis, reverses on ascent and stops under reduced motion. Both the sharp and blurred wet pane views receive the same fog and directional lightning. The 14 shared Dev rows use the Window seat preset as a base. Rebuilt the cabin WGSL.

Checked WebGPU at 1280 × 800 and both phone orientations, descent and ascent, and WebGL2 with reduced motion from 65 to −520 km. No GL or console errors. WebGPU moving at −20 km took about 19.5 ms per draw at 1280 × 800. Build, toy TypeScript, syntax, depth tests and diff checks passed. The root tsconfig still reports unrelated shared errors.

NEXT: Tom reviews the new Gas giant dive PR and the view through the glass at −20 km.
