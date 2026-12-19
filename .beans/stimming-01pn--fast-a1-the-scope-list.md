---
# stimming-01pn
title: FAST A1 · The scope list
status: completed
type: task
priority: normal
created_at: 2026-12-19T21:57:17Z
updated_at: 2026-12-19T22:07:42Z
parent: stimming-4ts1
---

Plan: `docs/plans/fast/bench.md`, Task A1. The steps there rule; this list is the progress.

Who: Sonnet, with an Opus review of the diff.

- [x] Step 1: Write the failing test
- [x] Step 2: Run `node --test tests/loadscope.test.mjs`
- [x] Step 3: Implement `loadScope`
- [x] Step 4: Run the test
- [x] Step 5: Commit

## Summary of Changes

Added `loadbench/scope.js` (`loadScope`, pure, no imports) and `tests/loadscope.test.mjs`. The real-list test checks `sonder` by its own number and version, because it is on the main shelf now.
