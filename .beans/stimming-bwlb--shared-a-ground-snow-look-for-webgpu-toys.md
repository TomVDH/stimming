---
# stimming-bwlb
title: 'Shared: a ground snow look for WebGPU toys'
status: todo
type: task
created_at: 2026-12-19T21:45:13Z
updated_at: 2026-12-19T21:45:13Z
blocked_by:
    - stimming-sayr
---

Tom, 2026-12-19: 'yes' to moving Dépanneur's ground snow look into `shared/`, once he is happy with it there. It waits for his sign-off of the snow in `stimming-sayr`.

What moves: `depanneur/src/snow/look.ts` (feathered cover, Worley clumps from `volnoise-tsl.ts`, satin sheen, damp ground) as a TSL module.
What stays in the toy: the height grid, the shovel and the ground's own colours.

- [ ] Tom signs the snow off in Dépanneur
- [ ] `shared/<name>-tsl.ts`, with its inputs as depth, depth around, loose and slope
- [ ] FX lab card, Dev rows, `shared/AGENTS.md` line
- [ ] Dépanneur calls it; its own copy goes
- [ ] Frame time before and after
