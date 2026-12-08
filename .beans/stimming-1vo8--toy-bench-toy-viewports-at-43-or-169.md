---
# stimming-1vo8
title: 'Toy bench: toy viewports at 4:3 or 16:9'
status: completed
type: task
priority: normal
created_at: 2026-12-06T08:02:11Z
updated_at: 2026-12-06T08:19:44Z
parent: stimming-ls6f
---

Tom, 2026-12-06: "For the toy bench fixes -- the viewports for the toys should ideall be 4:3 or 16:9 AR, not yet the case."

Now: Feedback's desktop frame fills its well (clamp(340px, 42vh, 420px) high, full width), so its ratio follows the window. Intro's stage is full width and clamp(420px, 64vh, 760px) high. Phone (375:812) and square frames are fixed. Share's card stays at 1200:630 (og:image).

- [x] Tom picks: 16:9 (Tom, 2026-12-06: "16:9")
- [x] Feedback desktop frame at that ratio (built, checked; waits on Tom's look)
- [x] Intro stage at that ratio: full width at 16:9, 78vh cap
- [x] Kitchen sink stages at that ratio: live bar and gate stages 16:9, 78vh cap; gates keep 460 px at 500 px and less
- [x] Tom's look, then commit (kitchen sink)
- [x] Pane check at 1280 x 800, 375 x 812 and 812 x 375 (Feedback, Intro)
- [x] Tom's look, then commit (Feedback, Intro)

## Summary of Changes

- Feedback's Desktop frame: the well fills the width at 16:9, capped at 78vh. Pin stage keeps its short well, letterboxed at 16:9. Split, Phone and Square are unchanged.
- Intro stage: full width at 16:9, capped at 78vh; Full screen is unchanged.
- Kitchen sink: the live bar stage and the four gate stages are 16:9, capped at 78vh. At 500 px and less, gates keep 460 px so the gate is not cut off.
- Share stays 1200:630.
- Seen elsewhere: the kitchen sink scrolls 23 px sideways at 812 x 375, before this change too (band 7's page).
