---
# stimming-ztam
title: 'Shared bar: long press on an action (onLong)'
status: completed
type: task
priority: normal
created_at: 2026-12-07T09:30:17Z
updated_at: 2026-12-07T09:34:40Z
---

Tom, 2026-12-07: long press the rotation button to lock rotation. He chose shared bar support.

- [x] ActionSpec gets onLong (shared/stim.ts)
- [x] A plain action runs onLong after a 500 ms press; the click after it does not run
- [x] Planetarium: long press Turn and H lock or free the turn
- [x] How to play row
- [x] Docs
- [x] Tom's look (Tom: 'Yes, commit')

## Summary of Changes

A plain bar action may take onLong: a 500 ms press runs it, and the click after it does nothing. Planetarium: a long press on Turn, or H, locks or frees the turn; Turn shows filled while locked. How to play lists both.
