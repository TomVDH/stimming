---
# stimming-wrd0
title: FAST A3 · Report and regression check
status: completed
type: task
priority: normal
created_at: 2026-12-19T21:57:18Z
updated_at: 2026-12-19T22:21:46Z
parent: stimming-4ts1
blocked_by:
    - stimming-vyrv
---

Plan: `docs/plans/fast/bench.md`, Task A3. The steps there rule; this list is the progress.

Who: Sonnet, with an Opus review of the diff.

- [x] Step 1: Write the failing tests with these rules, one assertion each
- [x] Step 2: Run `node --test tests/loadreport.test.mjs`
- [x] Step 3: Implement
- [x] Step 4: Run the test
- [x] Step 5: CPU seconds for the offline compiler
- [x] Step 6: Commit

## Summary of Changes

- `tools/loadreport.mjs`: parse a run, give states and causes, write the scoreboard, check regressions.
- `tests/loadreport.test.mjs`: 39 tests for the rule table, rulings and CLI exits.
- `docs/perf/beans.json`: empty bean map.
- `tools/fxc/fxc.py`: prints `cpu=` beside `seconds=`, round the D3DCompile call.
- `loadbench/AGENTS.md`: report commands.
