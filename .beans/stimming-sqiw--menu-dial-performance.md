---
# stimming-sqiw
title: 'Menu: dial performance'
status: in-progress
type: task
created_at: 2026-11-30T21:59:05Z
updated_at: 2026-11-30T21:59:05Z
---

Tom (2026-11-30): performance on main dial is bad; preload the main menu if needed. Measure dial costs; make one fix at a time, judged live by Tom.

- [x] Measure load, idle, hover, Re-roll in the in-app pane
- [x] Fix 1: preload the hand's loop videos at idle, as blobs
- [x] Measure fix 1 before and after
- [ ] Commit fix 1; Tom judges it live

## Fix 1 numbers (in-app pane, localhost, pane hidden)

- Before: hover to loop play 264 to 277 ms; one mp4 request (13 to 64 KB) at each hover.
- After: hover to loop play 251 to 263 ms; no loop request at hover; the hand's 12 loops (about 500 KB) load at idle after the stills.
- On Pages the gain is one network round trip per hover.
