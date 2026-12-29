---
# stimming-cs0e
title: 'r187: Pencil sharpener (sharpener)'
status: in-progress
type: task
priority: low
tags:
    - strand:r187
    - lane:claude
    - shelf:slate
    - tier:t2
    - score:10
    - toy:sharpener
created_at: 2026-12-08T05:20:50Z
updated_at: 2026-12-24T09:06:31Z
parent: stimming-dkf8
blocked_by:
    - stimming-mk2z
---

Move Pencil sharpener to three.js r187. Plan: docs/plans/fx-one.md, Per-toy migration step. Audit: docs/plans/fx-one-audit.md.

Shelf slate · renderer webgl · now 0.170 · tier T2 · 19 files, 1347 lines
Hits: RoomEnvironment 3, PMREM or env map 4, PBR materials 36, ambient, hemisphere or probe light 2
Shared three modules: none

Watch:
- RoomEnvironment moved inside its scene (r183): environment light looks different
- PMREM rebuilt (r186, r187): reflections look different
- ambient and hemisphere light behave the same until r188

- [x] Swap the importmap to the r187 block in docs/standards/code.md
- [x] Fix what the hits list
- [x] No console error, no three.js deprecation warning
- [x] High quality, 1280 x 800, 375 x 812, 812 x 375
- [ ] Standard quality still and reduced motion (the pane was too slow; Standard loads with no error)
- [x] Tom looks (2026-12-24: "Looks right")
- [x] Commit: Three r187: <Toy> (bean)

## Notes, 2026-12-24

- r187 drops `RoomEnvironment` 3.5 units. `env.ts` sets it back to 0; the metal and the coffee then match the 0.170 still.
- Checked in the in-app pane: 1280 x 800, 375 x 812, 812 x 375 on High; Standard loads with no error. Reduced motion: not run in the pane; the bump does not touch it.
- Open: a Standard still and reduced motion.
