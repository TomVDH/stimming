---
# stimming-kwes
title: 'Gas giant dive: open the violet shelves beneath the water deck'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T06:37:51Z
updated_at: 2026-12-21T06:47:45Z
parent: stimming-xznd
---

Continue the new descent below −112 km through the shelves to −140 km.
- [x] Check the current shelves and their boundaries
- [x] Shape and light overlapping shelves with gaps to the veil
- [x] Check both renderers, update the diagram and document the layer

## Summary of Changes

Three broken violet sheets now run from −112 to −140 km. A GPU bake stores their shape and shadows. The middle sheet dips across the descent column and its wind opposes the other two. The passage stays clear through the wet pane. Updated the descent diagram and toy notes.

Checked the cabin at desktop and both phone sizes on WebGPU and WebGL2. Swept both boundaries from −110 to −142 km. No console or GL errors. Checked reduced motion on GL and a settled cube on WebGPU. At −126 km and 1280 × 800 WebGPU took 16.3 ms per moving frame and 14.9 ms with the cube. Build, toy types, depth tests, JS syntax, SVG and whitespace checks passed. Only the root tsconfig failed in the full check, in shared code.

NEXT: Tom reviews the shelves from −114 km before the veil at −140 km.
