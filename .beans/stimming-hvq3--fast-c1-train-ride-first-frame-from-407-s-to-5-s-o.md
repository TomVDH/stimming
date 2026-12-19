---
# stimming-hvq3
title: 'FAST C1 · Train Ride: first frame from 40.7 s to 5 s or less'
status: draft
type: task
priority: high
created_at: 2026-12-19T21:57:27Z
updated_at: 2026-12-19T21:58:35Z
parent: stimming-9o3e
blocked_by:
    - stimming-suvf
---

Plan: `docs/plans/fast/toys.md`, The toy loop. Wave C1.

Measured once on 2026-12-19, on a busy PC: first frame 40.7 s, compile 39.4 s, blocked 35 s, 140 programs.

First recipe: R2. Lead: `src/main.ts:28` races `compileAsync` against 4 s, then draws, so the rest of the compile blocks the page. Then R6, R3.

Who: Opus for R3 and R5, Sonnet for the other recipes. Two sessions at most.

- [ ] 1. Read.
- [ ] 2. Measure.
- [ ] 3. Picture before.
- [ ] 4. Name the cause
- [ ] 5. Apply one recipe.
- [ ] 6. Picture after.
- [ ] 7. Check
- [ ] 8. Record.
- [ ] 9. Hand over.
