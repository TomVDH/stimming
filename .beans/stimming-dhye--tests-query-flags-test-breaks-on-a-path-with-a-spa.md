---
# stimming-dhye
title: 'Tests: query-flags test breaks on a path with a space'
status: todo
type: bug
priority: normal
created_at: 2026-12-05T20:45:00Z
updated_at: 2026-12-05T20:45:00Z
parent: stimming-51dy
---

tests/query-flags.test.mjs:43 takes the repo root from `new URL('..', import.meta.url).pathname`. On Tom's Mac the path holds "VIBE CODING", so the space stays %20 and the read fails. Use fileURLToPath.

- [ ] Swap to fileURLToPath
- [ ] npm test passes from a path with a space
