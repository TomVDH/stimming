---
# stimming-dhye
title: 'Tests: query-flags test breaks on a path with a space'
status: completed
type: bug
priority: normal
created_at: 2026-12-05T20:45:00Z
updated_at: 2026-12-09T10:11:26Z
parent: stimming-51dy
blocked_by:
    - stimming-2e6m
    - stimming-56vl
---

tests/query-flags.test.mjs:43 takes the repo root from `new URL('..', import.meta.url).pathname`. On Tom's Mac the path holds "VIBE CODING", so the space stays %20 and the read fails. Use fileURLToPath.

- [x] Swap to fileURLToPath
- [x] npm test passes from a path with a space


## Progress (2026-12-09)

The test now resolves the repo with `fileURLToPath(new URL('..', import.meta.url))`, so `/VIBE CODING/` no longer becomes `/VIBE%20CODING/`. The focused test and `node tools/query-flags.mjs --check` pass from the real path. `docs/query-flags.md` was regenerated because the fixed test exposed stale generated content.

The full `npm test` item stays open: 841 of 843 tests pass. Blockers are `stimming-2e6m` and `stimming-56vl`, both unrelated to the path fix.

The scanner also skips .worktrees now. Secondary checkouts no longer appear as a toy or change the generated report; the fixture proves it.

## Summary of Changes

The full suite is green: 858 of 858 pass from the real path (with its space), after `stimming-2e6m` and `stimming-56vl` landed. This bean's path fix (`fileURLToPath`), the `.worktrees` scanner skip and the regenerated query-flags doc were already committed; this closes the last item.
