---
# stimming-kvkh
title: 'PERF · Batch 0: shared API and the guard test'
status: draft
type: feature
created_at: 2026-12-08T04:20:12Z
updated_at: 2026-12-08T04:20:12Z
parent: stimming-8fes
---

SHARED, Tom's yes first. Plan section 2.
1 shared/detail.js: optional detail: () => 'low'|'standard'|'high'; low starts level 0 and dpr 1.
2 shared/stim.ts: perfDetailRow, perfLookRow helpers; look(), setLook(), onLook() mirroring quality(); normalizeDetail ('std' -> 'standard', 'medium' -> per Q3); one idempotent stored-key migration helper (plan section 6).
3 shared/signal.ts: a performance detail row hides the 2-way Quality row.
4 tests/perf-settings.test.mjs: plan section 4, with an exempt list so it passes before the batches (each batch removes its toys from the list).
5 docs/standards/code.md and DESIGN.md: where performance rows go.

- [ ] Tom answers Q1 to Q5 and Look options
- [ ] Tom's yes for the shared edits
- [ ] Build; npm run check; tests pass
- [ ] Planetarium and Star Chart checked live
- [ ] Committed and pushed

Plan and per-toy table: docs/plans/performance-standard.md (re-verify each row first; it is an audit, not truth). Rules: read AGENTS.md, docs/standards/code.md, docs/standards/process.md. Rule 5: one toy per session, Tom judges visible changes. Rule 3: shared/ edits need Tom's yes. Commit via tools/commit.sh with --hunks where others have uncommitted work. Stored choices must survive (section 6 of the plan). No em dashes. Never start a server or Playwright.
