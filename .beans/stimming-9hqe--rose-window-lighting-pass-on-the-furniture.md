---
# stimming-9hqe
title: 'Rose window: lighting pass on the furniture'
status: in-progress
type: task
priority: normal
created_at: 2026-12-23T06:45:07Z
updated_at: 2026-12-23T23:02:49Z
parent: stimming-gkdu
blocked_by:
    - stimming-ukyb
    - stimming-w1lx
---

One step from the first-wave review. Parent: `stimming-gkdu`.

## Facts

From the parent bean, 2026-12-13 to 2026-12-14. Check the line numbers before use.

- Tom asked for a max lighting upgrade, and for faux GI as a shared effect first.
- The shared effect is `stimming-w1lx`. It needs Tom's yes before an edit in `shared/`.

## Checklist

- [x] Pews and sconces take the sun, the window glow and the bounce
- [x] The bounce comes from the shared effect, with its Dev rows
- [x] Frame time measured before and after
- [x] `docs/toys/rosewindow.md` follows the change
- [ ] Tom's look

## Measured

Mac, 1883 x 1168, GPU timer, 2026-12-23. A still sun: no added cost. A moving sun: 4.2 ms without the bounce, 6.3 ms with it.
