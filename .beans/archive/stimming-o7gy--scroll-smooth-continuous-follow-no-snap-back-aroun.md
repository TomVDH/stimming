---
# stimming-o7gy
title: 'Scroll: smooth continuous follow; no snap back around the annex'
status: completed
type: bug
created_at: 2026-12-01T06:30:33Z
updated_at: 2026-12-01T06:30:33Z
---

Tom, 2026-11-30: a snap back to the top of the annex and weirdness after the transition; then: not smooth at all.

- [x] Causes: GSAP's frames froze while the annex held the page; quickTo kept stale positions; each wheel event restarted the ease; the first glide ran past the annex top and the lock yanked it back
- [x] heavyscroll: own native frames, continuous exponential follow, gives way to other scrolls, stops at the annex top the first time
- [x] Checked: 950 to 1950 evenly, no overshoot
- [ ] Tom judges the feel on his trackpad; PULL in shared/heavyscroll.js sets the weight

## Summary of Changes

shared/heavyscroll.js rewritten; shared/annex.js flags the first stop.
