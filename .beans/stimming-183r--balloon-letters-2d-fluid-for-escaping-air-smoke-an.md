---
# stimming-183r
title: 'Balloon letters: 2D fluid for escaping air, smoke and water'
status: in-progress
type: task
priority: normal
created_at: 2026-12-13T23:10:17Z
updated_at: 2026-12-14T02:13:23Z
parent: stimming-5q2k
---

Tom (2026-12-13): get the fire fluid (maybe 2D fluid) in here for the air escape, smoke and water effects.

shared/fluid2d.js is raw WebGL2; three.js is out of its scope. Plan: a second canvas over the stage with its own WebGL2 context runs the fluid; letters inject at their screen position. Import only, no shared/ edit.

- [x] Overlay canvas with fluid2d, idle when no dye
- [x] Escaping air from the hole drives a jet
- [x] Cloud letters shed smoke into it
- [x] Water letters splash when popped

- [x] Old puff particles retired; deflate runs about 3.4 s; fluid lingers about 14 s (Tom, 2026-12-13)
- [ ] Rebuild on shared/smoke2d (rule 1: no toy copy of a shared effect)
- [x] Lower cost: 128-cell grid, 10 pressure sweeps, smoke canvas at most 384 px (Tom, 2026-12-13)
- [ ] Later: the fluid look matches each material (Tom, 2026-12-13)
- [x] One WebGL context: the fluid runs in the three.js context, no second canvas (Tom, 2026-12-13)
- [x] Escaping air per material: bright cartoon air, green glow air for Glow, water for Water (Tom, 2026-12-13)
- [x] Lava breathes sooty smoke and orange embers; plain air a little dimmer (Tom, 2026-12-13)
- [x] Glitter jets fine flakes on the toy's confetti pieces; the shader twinkle is gone (Tom, 2026-12-13)
- [x] Latex and Leather breathe thin blue-grey cigarette wisps (Tom, 2026-12-13)
- [x] Chrome spits beads of liquid mercury (Tom, 2026-12-13)
- [x] Carbon blows hard grey race-car exhaust (Tom, 2026-12-13)
- [x] ~~Skin bleeds dark red drops~~ (Skin removed, Tom, 2026-12-13)
- [x] Eyeball sheds a stream of tumbling eyeballs, each with its own iris (Tom, 2026-12-13)
- [x] Corduroy sheds curly strands of its yarn (Tom, 2026-12-13)
