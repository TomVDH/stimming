---
# stimming-o652
title: 'PERF · Batches 4 to 13: Class B, own pixel-ratio code to detail.js'
status: todo
type: task
created_at: 2026-12-08T04:20:13Z
updated_at: 2026-12-08T04:20:13Z
parent: stimming-8fes
blocked_by:
    - stimming-kvkh
---

96 toys, about 10 per batch, one toy per session. First those with their own lowDpr/slow counters: morpher, pins, galaxy, prism, kaleido, ferro, neon, magnet, soap, glass, chladni, pendulum, pool; then the rest of the main shelf; then the Lab. Toy list: the plan's table, class B.
Recipe (plan section 3, Class B): import detail; replace lowDpr/slow counters and onQuality listeners with detail({ maxDpr, budget, onChange: resize }); pixelRatio -> D.dpr; D.frame(dt) per active frame; whenVisible and idle sleep still pause. Delegable to Kimi per toy with a diff check; Tom spot-checks each batch live.

- [ ] One child bean per batch, created when the batch starts

Plan and per-toy table: docs/plans/performance-standard.md (re-verify each row first; it is an audit, not truth). Rules: read AGENTS.md, docs/standards/code.md, docs/standards/process.md. Rule 5: one toy per session, Tom judges visible changes. Rule 3: shared/ edits need Tom's yes. Commit via tools/commit.sh with --hunks where others have uncommitted work. Stored choices must survive (section 6 of the plan). No em dashes. Never start a server or Playwright.
