---
# stimming-6crs
title: 'PERF · Batch 1: Class C, the custom-row toys'
status: todo
type: task
created_at: 2026-12-08T04:20:12Z
updated_at: 2026-12-08T04:20:12Z
parent: stimming-8fes
blocked_by:
    - stimming-kvkh
---

Toys: planetarium, starchart, fire, ink, deepfield, railgun, flarestack, motorway. One per session, child bean each when started.
Recipe (plan section 3, Class C): run the stored-key migration first; replace custom rows with perfDetailRow/perfLookRow in bar.performance; quality: false where Detail is 3-way; keep Dev Performance rows (fps, fxaa) in dev group Performance; remove the toy from the test's exempt list.
Planetarium already has the Performance group (Motion, Detail): rename Motion to Look, std to standard.

- [ ] planetarium  - [ ] starchart  - [ ] fire  - [ ] ink
- [ ] deepfield  - [ ] railgun  - [ ] flarestack  - [ ] motorway

Plan and per-toy table: docs/plans/performance-standard.md (re-verify each row first; it is an audit, not truth). Rules: read AGENTS.md, docs/standards/code.md, docs/standards/process.md. Rule 5: one toy per session, Tom judges visible changes. Rule 3: shared/ edits need Tom's yes. Commit via tools/commit.sh with --hunks where others have uncommitted work. Stored choices must survive (section 6 of the plan). No em dashes. Never start a server or Playwright.
