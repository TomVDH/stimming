---
# stimming-vyrv
title: FAST A2 · The bench page
status: completed
type: task
priority: normal
created_at: 2026-12-19T21:57:18Z
updated_at: 2026-12-19T22:13:08Z
parent: stimming-4ts1
blocked_by:
    - stimming-01pn
---

Plan: `docs/plans/fast/bench.md`, Task A2. The steps there rule; this list is the progress.

Who: Sonnet, with an Opus review of the diff.

- [x] Step 1: Build the page
- [x] Step 2: Set the base path
- [x] Step 3: Set the run header
- [x] Step 4: Retry a dropped load once
- [x] Step 5: Check four toys in the Browser pane
- [x] Step 6: Make it honest on a busy PC
- [x] Step 7: Write `loadbench/AGENTS.md`
- [x] Step 8: Commit

## Summary of Changes

- Added `loadbench/index.html`, `bench.js`, `queue.js`, `reference.glsl`, `AGENTS.md`.
- Moved `probe.js` to `loadbench/`; added `reference()` and the `ref` and `noisy` columns.
- `queue.js` holds the retry of a dropped load and the noisy rule, tested in `tests/loadqueue.test.mjs`.
- Browser check on fidget, glass and whip: done, two rows, `whip` out of scope. Lava's check moved to A6.
