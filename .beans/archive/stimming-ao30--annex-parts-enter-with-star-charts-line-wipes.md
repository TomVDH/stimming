---
# stimming-ao30
title: 'Annex: parts enter with Star Chart''s line wipes'
status: completed
type: task
created_at: 2026-12-01T03:49:10Z
updated_at: 2026-12-01T03:49:10Z
---

Tom, 2026-11-30: the annex content uses the entry flashes of Star Chart's info article.

- [x] Each part below the title: white bar for 3 frames, then text; one every 3 frames
- [x] Articles enter part by part; lines wait until in view
- [x] Checked in Pins ?lorem: 11 parts, all entered on scroll

## Summary of Changes

shared/annex.js: shutLines and runLines with an IntersectionObserver queue. shared/annex.css: ax-shut and ax-wipe.
