---
# stimming-3sfc
title: 'Shared: How to play puts gestures first, then keycaps, and the keycaps get smaller'
status: completed
type: task
priority: normal
created_at: 2026-12-08T09:52:04Z
updated_at: 2026-12-08T10:13:37Z
---

Tom, 2026-12-08: 'group mouse / gamepad / touch options first and then keycaps -- lets make the keycaps a little smaller'. Scope: shared How to play sheet (shared/signal.ts, signal.css), Planetarium first as the reference (Tom: 'Shared, Planetarium first'). shared/AGENTS.md: worktree and PR, code review before merge.

- [x] signal.ts: sort rows into gesture rows (any drawing) then key rows (keycaps only), a gap row between them when both exist
- [x] signal.css: the gap, and the keycap a little smaller (26px to 22px, 12px type)
- [x] Check Planetarium at 1280, 375x812, 812x375 (375 and 812x375 by layout measurements in frames: columns, overflow, fit; no screenshot)
- [x] Check two mixed toys (Planetarium, Star Chart). A toy with gestures only or keys only adds no gap, by code; not opened in a browser
- [x] npm run check and tests pass
- [x] PR, code review, merge

## Summary of Changes

Shared How to play lists rows with a drawing first, a gap, then rows of keycaps alone; keycap 26 to 22 px, type 11 px. PR 137 merged. DESIGN.md and bar-v3 updated. Planetarium, Star Chart and Deep Field checked on main.
