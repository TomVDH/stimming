---
# stimming-29d2
title: FAST A4 · The static guard
status: completed
type: task
priority: normal
created_at: 2026-12-19T21:57:19Z
updated_at: 2026-12-19T22:30:20Z
parent: stimming-4ts1
blocked_by:
    - stimming-01pn
---

Plan: `docs/plans/fast/bench.md`, Task A4. The steps there rule; this list is the progress.

Who: Sonnet, with an Opus review of the diff.

- [x] Step 1: Write the test
- [x] Step 2: Run it with an empty `exempt.json`
- [x] Step 3: Run it again
- [x] Step 4: Run `npm test`

## Summary of Changes

- `tests/loadpath-rules.mjs`: the five rules as plain functions of text, with a comment stripper.
- `tests/loadpath.test.mjs`: rule fixtures and the shelf test. One message lists every problem by rule.
- A page that loads a module from `../<id>/` (script or modulepreload) also counts that toy's own files. Stylesheet links do not.
- `docs/perf/exempt.json`: today's breakers per rule. Counts: mark 15, importmap-head 1, preload-three 62, async-compile 54, fail-line 3.
