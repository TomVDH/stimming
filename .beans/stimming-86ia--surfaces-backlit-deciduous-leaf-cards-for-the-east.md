---
# stimming-86ia
title: 'Surfaces: backlit deciduous leaf cards for the East Van View'
status: completed
type: task
priority: normal
created_at: 2026-12-28T05:29:20Z
updated_at: 2026-12-28T05:39:33Z
parent: stimming-sluc
---

Tom approved a shared surface baked from our own Blender tree, plus taller deciduous trees. Feature worktree stimming-fyt4.
- [ ] Add the shared surface, its bench entry, controls and example.
- [ ] Build the tree variant from the saved master and wire it into stop 6.
- [x] Check both backends, performance, tests and the saved Blender iteration.

WebGPU and WebGL2: tested the card, its Wiring sample and the View. 225 tests passed. The full tree iteration is in # 1656 beside the master, with the twig packed. The View loads 582,702 triangles, 2,173,896 bytes of scene plus the 34,051 byte texture. WebGPU drive median 35.4 ms at 1808×1720, WebGL2 parked median 33.3 ms at 1582×1505 after adaptation.
