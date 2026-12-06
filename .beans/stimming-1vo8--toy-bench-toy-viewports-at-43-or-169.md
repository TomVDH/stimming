---
# stimming-1vo8
title: 'Toy bench: toy viewports at 4:3 or 16:9'
status: in-progress
type: task
priority: normal
created_at: 2026-12-06T08:02:11Z
updated_at: 2026-12-06T08:12:42Z
parent: stimming-ls6f
---

Tom, 2026-12-06: "For the toy bench fixes -- the viewports for the toys should ideall be 4:3 or 16:9 AR, not yet the case."

Now: Feedback's desktop frame fills its well (clamp(340px, 42vh, 420px) high, full width), so its ratio follows the window. Intro's stage is full width and clamp(420px, 64vh, 760px) high. Phone (375:812) and square frames are fixed. Share's card stays at 1200:630 (og:image).

- [x] Tom picks: 16:9 (Tom, 2026-12-06: "16:9")
- [x] Feedback desktop frame at that ratio (built, checked; waits on Tom's look)
- [x] Intro stage at that ratio: full width at 16:9, 78vh cap
- [ ] Kitchen sink stages at that ratio
- [x] Pane check at 1280 x 800, 375 x 812 and 812 x 375 (Feedback, Intro)
- [x] Tom's look, then commit (Feedback, Intro)
