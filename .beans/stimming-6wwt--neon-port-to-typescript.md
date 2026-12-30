---
# stimming-6wwt
title: 'Neon: port to TypeScript'
status: completed
type: task
tags:
    - toy:neon
created_at: 2026-12-15T02:30:59Z
updated_at: 2026-12-28T23:52:04Z
---

Mechanical TS port per docs/standards/typescript.md. Scope: main shelf and slate toys only (Tom, 2026-12-14).

- [x] Port finished: `neon/src/main.ts` has 0 strict errors and the page loads `./dist/main.js` (2026-12-23). The intro script stays inline, as in `chladni`.
- [x] Compiled output matches the parked file, apart from the intro lines.
- [x] Headless frames (SwiftShader, 760x560): 10 frames, old page against new, 0 pixels differ.
- [x] Tom: the port is fine; close it (2026-12-28).

Notes:

- `shared/stim.ts` types choice values as strings. Neon passes numbers, so two casts cover this. No runtime change.
- No toy doc exists for Neon. None was written here.
