---
# stimming-183r
title: 'Balloon letters: 2D fluid for escaping air, smoke and water'
status: in-progress
type: task
priority: normal
created_at: 2026-12-13T23:10:17Z
updated_at: 2026-12-14T00:26:33Z
parent: stimming-5q2k
---

Tom (2026-12-13): get the fire fluid (maybe 2D fluid) in here for the air escape, smoke and water effects.

shared/fluid2d.js is raw WebGL2; three.js is out of its scope. Plan: a second canvas over the stage with its own WebGL2 context runs the fluid; letters inject at their screen position. Import only, no shared/ edit.

- [ ] Overlay canvas with fluid2d, idle when no dye
- [ ] Escaping air from the hole drives a jet
- [ ] Cloud letters shed smoke into it
- [ ] Water letters splash when popped

- [x] Overlay canvas with shared/fluid2d; rests when empty, off under reduced motion
- [x] Escaping air and Cloud smoke and Water splashes feed the fluid
- [x] Old puff particles retired; deflate runs about 3.4 s; fluid lingers about 14 s (Tom, 2026-12-13)
- [ ] Rebuild on shared/smoke2d (rule 1: no toy copy of a shared effect)
