---
# stimming-824z
title: 'Megacity: doorways stand only on blind inboard walls'
status: completed
type: bug
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-15T17:20:12Z
updated_at: 2026-12-15T17:25:46Z
parent: stimming-msj1
---

Tom's yes, 2026-12-15. Corner and notched rooms in shared/megacity/ placed back-wall doorways against adjacent exterior-windowed rooms, so turning the camera showed no doorway on the other side of the wall.

- [x] Mark blind inboard doorway spans in vanPlans (shared/megacity/vancouver.js)
- [x] Restrict rmFurnish doorways to blind spans and bump rooms-near-30 (shared/megacity/near/rooms.js)
- [x] Add regression test proving no doorway backs onto exterior glass or another glazed room
- [x] Run sonder, rooms, vancouver tests and npm run check

## Summary of Changes

- Packed a two-bit blind back-wall doorway mask (`0..3` at `4194304`) per room box in `vanPlans` (`shared/megacity/vancouver.js`), testing that points behind each candidate doorway span lie inside the floor plate, clear of recessed notches, and outside every other exterior-windowed room.
- Unpacked `rmDoor` in `rmWindow` and restricted `rmFurnish` doorways to allowed blind ends (`shared/megacity/near/rooms.js`), bumping the shader cache key to `rooms-near-30`.
- Added a world-space doorway invariant test across all five tower kinds and three seeds in `tests/sonder-plans.test.mjs`.
