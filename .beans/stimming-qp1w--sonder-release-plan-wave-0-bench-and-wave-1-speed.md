---
# stimming-qp1w
title: 'Sonder: release plan, wave 0 bench and wave 1 speed (Sonnet tasks)'
status: in-progress
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-15T07:19:56Z
updated_at: 2026-12-15T09:22:44Z
parent: stimming-msj1
---

Plan: docs/plans/sonder-release.md. Branch feature/sonder-release, commits local only (Tom decides the merge).

- [x] 0.1 Bench page state (?bench)
- [ ] 0.2 Load and compile time per tier, table in the plan
- [x] 1.2 Early out: blinds and shut curtains skip the room (identical output). Dark-room skip left out: it changes the faint fixture shape, needs Tom's look
- [x] 1.3 Cull the far field by sector (16 slices per kind, one mesh each)
- [x] 1.4 Show only Megacity copies in view (box vs frustum; the cube capture shows all)
- [x] 1.5 Small decor and balcony folk hidden under 2 px (per tower). Per-face hiding not done: decor, rails, bulbs and folk are one merged mesh per tower in shared/megacity/vancouver.js; needs a shared bean and Tom's yes
- [x] 1.6 Compile behind the intro (the tower, sky, city and neighbours already did; the veil, fall and street join them)
- [x] 1.7 Rare rooms read once per tower (WeakMap)
- [x] 1.8 Refresh the mirrored city only when sky, light or towers change (key of the inputs)
- [x] 1.9 Three rungs: 0.85x, 0.7x pixels, then the low tier; slow limit follows film's beat
- [x] 1.12 TV loops load behind the intro (arm after the first frame); the concert file loads when its show is near; the four loops already waited for sound on
- [x] Checked in the pane on a static server for this worktree: ?dev runs clean, ?bench prints a table (pane medians 1.7 to 3.2 ms, worst 65 to 140 ms, 218 to 277 calls, 7.2 M triangles, medium tier, first frame 3.0 s warm)
- [ ] 0.2 table on high, medium and low, and on Tom's machine


## Plan of 2026-12-14 (speed, sharpness, mood, article)

- [x] 6: mid towers in view (far field, in frustum, under 1.1 km) change a room every 0.7 to 2 s on their own clock; each flip keeps its tower at the night's share
- [x] 4: list what spawns indoors and show Tom what is doubtful (docs/plans/sonder-items.md)
- [x] 4: tags proposed in the doc; a room cannot pick a balcony item today (two separate lists). Code tags wait for a shared bean and Tom's yes
- [x] 4: fixed balcony places, one item each (bean stimming-mnky)
- [x] 4: one face owns a wrapped corner (bean stimming-mnky)


## Release checks (plan 8.2 and 8.3)

- [x] 8.2 Size: sonder/ 2.63 MB (sound 2.5 MB of it), shared/megacity 0.63 MB, TV loops 0.45 MB: about 3.8 MB, under the 5 MB limit
- [x] 8.3 GPU loss: loseContext then restoreContext in the pane; the picture redraws and the share holds. loadWatch prints its 'GPU reset' line. Hidden tab and reduced motion read from code only (wake is guarded, the TV and life respect reduced, the bench halts the loop); not run in the pane
- [x] 8.4 docs/toys/sonder.md written (credits and help copy stay as they are)


- [x] 4.2 Dimmer levels: lit rooms burn bright, at evening level (0.62) or on one lamp (0.32), lower later in the night; a tap lights a room at full; Dev row 'Room dimmer' (0 is all bright). Needs Tom's eye


- [x] 2.2 Feature wall in one room of four (back wall): colour, wood slats, brick, tile, paper in four patterns, half-height panelling. Needs Tom's eye
- [x] 2.5 Ceilings: cornice, beams, board-marked concrete, ceiling rose (cache key rooms-near-24). Needs Tom's eye


- [x] Spread: neighbouring rooms differ in paint, art, fixtures, shelf things, ceilings and feature walls (R2 lattice key, rooms-near-25); neighbouring balconies avoid each other's things
- [x] Hanging plants retuned: one to three pots, uneven places and drops, one or two ropes, own trails
- [x] Wall art: eight styles, tall and wide frames; a lava lamp in about one slot in ten
- [x] Zoom stays sharp: bokeh blur stops growing past 250 mm


- [x] Outside PBR: concrete roughness spread about twice as wide, a broad wear term, and a stronger bump with a slow undulation on slabs and walls (surfacePatch sf4). Needs Tom's eye; no real edge bevel (no edge data in the mesh)


- [x] Roof lamps: the light pool on the wall falls off in 44 fine steps (no bands), softer glint. Red aircraft lights: beat slowed to about 15 s, deeper swell that never goes out, wider halo. Not seen in the pane; needs Tom's eye


- [x] Slab edges rounded: boxes() gets bevelBox (long edges along the face, 3.5 cm, normals blend across the round, ends flat so column joints show no groove). Slabs only; rails, nooks and props stay flat. Run ?bench for the triangle cost


- [x] Sky garden parked: SKY_GARDEN = false in vancouver.js (its floor reads as a normal floor, balconies return on it); the 'garden' slow-TV cut is out of the order. Set the flag true to bring it back


- [x] 4.4 Checked: a TV, a grow light and a neon fixture already tint their room (the fixture tint and the TV colour in rooms.js). The aquarium is a flat silhouette with no room light; no change made
- [x] 4.6 Bedrooms light late and go dark last (they skip most flips; the room use comes from the plans). The hall-first step is not done: the hall behind the door is a shader cycle with no per-window state


- [x] 7.2 Near the roof the eye rises to the aim's height: rooms there are seen level (the drop fades out over 36 m, then the climb over the edge takes over). Needs Tom's eye
- [x] 7.4 TV loops: eight loops drawn from all 93 in shared/loops on each load. No Sonder loop exists yet, so none is added


- [x] 4b.8 tests/sonder-devrows.test.mjs: each shared module Sonder imports must show its Dev group and have a preset entry. Open gaps (output, daytime, bokeh rows; precip preset) are todos, so the run stays green


- [x] Lava lamp fix: slots had been given the old set 47, a 1.7 m rare find. Now a 45 cm lamp on a side table (set 90, glass material 24.3, rooms-near-26), floor slots only. Not yet seen in the pane


- [x] Lava lamps: small (30 cm glass, ball cap, stepped base, tapered glass in six slices), six wax and liquid colour pairs, only in rooms lit below 0.7 (dim, lamp-only or dark), 30% of floor slots there. rooms-near-27. Not seen in the pane yet


- [x] The tall lava lamp (set 47, a rare find) rebuilt with the same tapered shape as the small one: stepped base, six glass slices, ball cap. Same six colours. Not seen in the pane


- [x] Three odd rooms (about 1.8% each of plain living rooms): a wall of monitors on a night-shift desk (set 91), a room under dust sheets with a bare globe (set 92), and a too-deep room (about 1 in 80 living rooms and bedrooms run 2.4 times deeper plus 8 m). rooms-near-28. Compiles; none seen yet in the pane


- [x] Too-deep room removed: a deeper room cut through the rooms of the next face, so it did not match when the view turned round the tower. The monitor wall and dust-sheet rooms stay (they change furniture only, not the room's box)
