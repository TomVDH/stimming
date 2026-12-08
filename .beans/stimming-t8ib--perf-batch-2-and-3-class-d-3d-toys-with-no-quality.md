---
# stimming-t8ib
title: 'PERF · Batch 2 and 3: Class D 3D toys with no quality wiring'
status: todo
type: task
created_at: 2026-12-08T04:20:12Z
updated_at: 2026-12-08T04:20:12Z
parent: stimming-8fes
blocked_by:
    - stimming-kvkh
---

16 toys, two batches of 8 (plan section 5), only those Tom keeps after Q4: postcard, marble, plasma, frost, flock, orbits, benelux, sand; whip, tapemeasure, riffle, typewriter, marblerun, pizza, papertear, contraption. Verify each renderer first (the audit may be wrong).
Recipe: quality: true; const D = detail({ maxDpr: 2, budget: 1.4e6, onChange: resize }); D.dpr on resize; D.frame(dt) in the active loop; idle still sleeps. Exempt DOM/canvas toys (fidget, harmono, musicbox, flap) go on the test's permanent exempt list.

- [ ] Batch 2 (8)  - [ ] Batch 3 (8)

Plan and per-toy table: docs/plans/performance-standard.md (re-verify each row first; it is an audit, not truth). Rules: read AGENTS.md, docs/standards/code.md, docs/standards/process.md. Rule 5: one toy per session, Tom judges visible changes. Rule 3: shared/ edits need Tom's yes. Commit via tools/commit.sh with --hunks where others have uncommitted work. Stored choices must survive (section 6 of the plan). No em dashes. Never start a server or Playwright.
