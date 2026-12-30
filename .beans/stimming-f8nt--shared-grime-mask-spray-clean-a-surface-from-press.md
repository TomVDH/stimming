---
# stimming-f8nt
title: 'Shared: grime mask, spray-clean a surface (from Pressure washer)'
status: scrapped
type: task
priority: normal
tags:
    - shelf:link
    - toy:drone
created_at: 2026-12-18T18:47:59Z
updated_at: 2026-12-18T19:02:47Z
parent: stimming-vk1p
---

Needs Tom's yes before the edit (AGENTS.md rule 3). Worktree and PR (`docs/standards/process.md`).

Move Pressure washer's grime logic out of `washer/index.html` into one shared module: grime layers, the clean mask the jet paints, wet and dry, run-off. Zena Wash (stimming-5j4s) is the second user: it paints the mask on a 3D facade from raycast UVs.

- [ ] Read `docs/standards/shared-fx.md` and `shared/AGENTS.md`
- [ ] A module that paints a mask from stamps (position, size, angle, power) and works on a 2D floor and a UV-mapped surface
- [ ] Pressure washer moves to it with no visible change (Tom compares)
- [ ] FX lab card (`fxlab/?m=grime`)
- [ ] Dev-sheet rows from `shared/devrows.js`
- [ ] Row in the Files table of `shared/AGENTS.md`
- [ ] `/code-review` before merge



## Reasons for Scrapping

Tom, 2026-12-18: Pressure washer is not rewritten; Zena Wash is a new page. The grime code lives in `drone/zd1000/wash/grime.js`: only that page uses it. Plan: docs/plans/zena-wash.md.
