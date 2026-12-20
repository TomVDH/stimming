---
# stimming-5dri
title: 'Module dev rows: one standard Dev group per shared module'
status: todo
type: feature
priority: normal
created_at: 2026-11-30T08:31:46Z
updated_at: 2026-12-19T11:46:23Z
parent: stimming-vmj5
---


Tom, 2026-11-30: "for our modules -- ensure that their implementation in toys come with standardized, neatly grouped and cleanly mapped controls for the dev mode".

Today: each toy hand-writes its Dev rows. Module knobs show in few toys, under mixed groups (Post, Look, Light, Image, none), with own labels, ids and ranges.

Proposal:
- shared/devrows.js (needs Tom's yes: shared/) exports one row set per module: glowRows, gradeRows, outputRows, flareRows, daytimeRows, cloudRows, smokeRows, precipRows, skyRows, waterRows.
- One group per module, named as the module (Glow, Grade, Output, ...). Fixed order, fixed ids (glow.threshold), labels and ranges from one table that FX lab's bench.js also reads.
- A row maps 1:1 to a module argument. The toy passes its values object and a redraw callback.
- Toy rows come first, in toy-named groups; module groups follow.
- Rollout one toy at a time, in each toy's own chat; first pilot: one toy Tom picks.

- [x] Tom's yes on the shape (2026-11-30: "Yes, pilot Wires")
- [x] shared/devrows.js and the shared range table; bench.js reads it (Glow, Grade, Output first)
- [x] Pilot toy: Wires (Light, Film, then Glow, Grade, Output)
- [ ] Rule line in docs/standards/code.md (Tom's words)
- [x] Per-toy beans for the rest: 64 children (18 main shelf at normal, 46 Lab at low)

Table: Flare (flFlare and flBuoy keys, by call), Daytime and Clouds added 2026-11-30. Smoke, Precip, Sky and Water added the same day: the table covers every module.

Parked 2026-12-06, docs/plans/equalize.md

## 2026-12-19

Tom, 2026-12-19: the FX lab strand resumes as docs/plans/fx-front.md, bean stimming-fyw3. Rows live with each module; the 64 toy beans are one list in stimming-81l4.
