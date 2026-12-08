---
# stimming-9xgo
title: 'PERF · Batches 14 to 20: Class A and E verification'
status: todo
type: task
created_at: 2026-12-08T04:20:13Z
updated_at: 2026-12-08T04:20:13Z
parent: stimming-8fes
blocked_by:
    - stimming-kvkh
---

71 Class A toys and 3 Class E (beiaard, harp, zipper). Verify quality: true, detail.js wiring (onChange resizes, frame(dt) only when active), move any perf rows into bar.performance. Class E keeps fitCanvas with onQuality(resize). Mostly read checks: Gemini or Kimi can audit, Claude commits fixes.

- [ ] Audit pass
- [ ] Fix batches

Plan and per-toy table: docs/plans/performance-standard.md (re-verify each row first; it is an audit, not truth). Rules: read AGENTS.md, docs/standards/code.md, docs/standards/process.md. Rule 5: one toy per session, Tom judges visible changes. Rule 3: shared/ edits need Tom's yes. Commit via tools/commit.sh with --hunks where others have uncommitted work. Stored choices must survive (section 6 of the plan). No em dashes. Never start a server or Playwright.
