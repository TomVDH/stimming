---
# stimming-myjq
title: 'Bar v3: About is a book, set apart at the bar''s end'
status: completed
type: task
created_at: 2026-11-30T22:04:58Z
updated_at: 2026-11-30T22:04:58Z
---

Tom, 2026-11-30: "instead of i we'd want a book icon or something -- also we want to slightly differently lay out that button so it's distinguished from the rest".

- [x] An open book icon in place of the i
- [x] Its own group at the bar's end, after a slash; the keycap filled with the toy's ink
- [x] docs/plans/bar-v3.md, DESIGN.md ruling

## Summary of Changes
shared/signal.js: BOOK_SVG; About leaves the main controls and gets its own group (sg-read). shared/signal.css: the filled keycap. The annex still catches the click by its .sg-about class. Checked on Pop field: the bar reads Gloss, Shuffle // Settings, Sound, ? / book.
