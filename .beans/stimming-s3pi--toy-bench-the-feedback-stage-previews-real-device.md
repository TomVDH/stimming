---
# stimming-s3pi
title: 'Toy bench: the Feedback stage previews real device sizes'
status: completed
type: bug
priority: normal
created_at: 2026-12-08T20:26:48Z
updated_at: 2026-12-08T21:02:03Z
---

Tom, 2026-12-08: the intro's type looks very small now and then in the desk, not consistently. Cause: the Feedback stage's iframe is the size of the well, so Phone is a 157 px-wide viewport, not 375; the intro's fit then shrinks copy to 5.2 px. Fix: render the frame at 1280x800 (Desktop), 375x812 (Phone) and 800x800 (Square) and scale it into the well. Tom chose the preview fix first; shared/intro.js is untouched.

Done: the Feedback frame is a real device viewport (1280x720, 375x812, 800x800) scaled into the well with --frame-s, refreshed on a ratio change; the Desktop stage keeps Tom's 16:9. Measured in the pane: Phone renders at 375x812 with the intro name 33.8 px and copy 13.5 px, the same as the live page; Desktop 1280x720 at 54 / 13.7; Square 800x800 at 60 / 15.2. shared/intro.js untouched.

Not reproduced again: one early Desktop preview shrank to --copy-k 0.4 at a true 1280x800, then 12 fresh previews were clean. The shared intro fits twice (at build and on fonts.ready) and never after that; if a real page shows it again, a re-fit on image load is its own bean.
