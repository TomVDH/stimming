---
# stimming-79z5
title: 'Annex: five clicks on the title''s emblem unlock dev mode'
status: completed
type: task
created_at: 2026-11-30T10:54:59Z
updated_at: 2026-12-05T20:15:00Z
---

Tom, 2026-11-30: five clicks on the emblem in the annex's title block unlock dev mode.

Implemented Way 1 (reload with `?dev` so both shell and `?dev`-reading toys see it; awaiting Tom's check on Pop field and a `?dev` toy):

- [x] Picked Way 1 (reload into `?dev` so every toy and the shell see it cleanly)
- [x] Five clicks on .ax-badge in shared/annex.js, counted within about 2 s
- [x] A small mark on the fifth click; none under reduced motion
- [x] A way back out of dev mode (`Exit dev` button in Dev popover, or 5 clicks again)
- [ ] Check on Pop field and one toy that reads ?dev itself
- [x] docs/plans/annex.md

## Summary of Changes

Closed in the 2026-12-05 bean audit: the work is on main (556dcff). Any open live check moved to stimming-yg2v.
