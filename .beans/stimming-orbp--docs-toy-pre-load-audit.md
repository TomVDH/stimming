---
# stimming-orbp
title: 'Docs: toy pre-load audit'
status: completed
type: spike
priority: normal
created_at: 2026-12-15T01:09:47Z
updated_at: 2026-12-15T01:21:36Z
---

Tom, 2026-12-14: 'spin up a new session that looks at all toys that need more graceful or clean, standardized pre-loading'. Read-only audit. Report: docs/plans/preload-audit.md.

- [x] Read the standards and the shell's load path
- [x] Sweep every toy's load code
- [x] Group findings by pattern
- [x] Propose one pre-load contract
- [x] Rank the toys
- [x] Write the report and commit

## Summary of Changes

Read-only audit; no code changed. Report: docs/plans/preload-audit.md. A standard path exists in parts (pageReady, stage, buildSteps, later, loadWatch, backend.ts, the .fail line) with no single call. 15 fault patterns, a proposed toyLoad contract for shared/stim.ts (needs its own bean and Tom's yes), and a ranked list. Fix first: Star Chart, Train Ride with Border Run, Tornado alley, Bread Machine, Pressure washer or Fireworks. No load time was measured.
