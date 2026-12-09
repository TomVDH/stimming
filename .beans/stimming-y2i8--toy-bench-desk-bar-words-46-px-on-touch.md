---
# stimming-y2i8
title: 'Toy bench: desk bar words 46 px on touch'
status: completed
type: task
priority: normal
created_at: 2026-12-06T07:15:25Z
updated_at: 2026-12-09T00:25:38Z
parent: stimming-ls6f
---

From stimming-tgg6. The desk's own bar words (.w in desk.css: tab row, More, the Share bar) stay 40 px on touch; the rule is 46 px. Visible: the phone header grows about 12 px. Tom's yes before the build.

- [x] Tom's yes
- [x] desk.css: .w 46 px under pointer: coarse; compact words stay at default (44px post-6g0x, not scaled to 46px)
- [x] Check at 375 x 812 and 812 x 375

## Summary of Changes

Checked on the in-app pane at exact iframe viewports of 375 x 812 and 812 x 375. The browser tool has no touch emulation, so the shipped pointer-coarse media rule was enabled live through CSSOM for the check; no file changed.

- --h-control computes to 46 px.
- Header, tab and More words measure 46 px in both orientations.
- Compact form words remain 44 px, as required.
- 375 px: document width 375, header 93 px, tab strip 343 px with a 472 px scroll width and the right edge fade.
- 812 px: document width 812, header 93 px, no tab overflow.
- The full Feedback form renders without sideways page overflow.
