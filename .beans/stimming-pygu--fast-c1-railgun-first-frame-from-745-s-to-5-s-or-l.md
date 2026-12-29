---
# stimming-pygu
title: 'FAST C1 · Railgun: first frame from 74.5 s to 5 s or less'
status: draft
type: task
priority: high
created_at: 2026-12-19T21:57:26Z
updated_at: 2026-12-19T21:58:34Z
parent: stimming-9o3e
blocked_by:
    - stimming-suvf
---

Plan: `docs/plans/fast/toys.md`, The toy loop. Wave C1.

Measured once on 2026-12-19, on a busy PC: first frame 74.5 s, compile 74.1 s, blocked 49.5 s, 112 programs.

First recipe: R2. Lead: `src/main.ts:64` to `:92` shows every hidden piece (the charge, the shot, the hit), compiles them all and renders, before the first frame. Move that warm-up to `later()`. It also sets no target before `compileAsync`. Then R6, R3.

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
