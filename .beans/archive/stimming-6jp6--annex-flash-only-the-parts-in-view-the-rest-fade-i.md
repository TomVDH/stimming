---
# stimming-6jp6
title: 'Annex: flash only the parts in view; the rest fade in from grainy blur'
status: completed
type: task
created_at: 2026-12-01T03:51:06Z
updated_at: 2026-12-01T03:51:06Z
---

Tom, 2026-11-30: keep the entry flash to what is in the viewport; everything below appears through the toy grid's old grainy blur.

- [x] Parts in view at entry: line wipes
- [x] Parts below: grainy blur fade at 30 fps as they reach the view
- [x] A fast jump past a part still shows it
- [x] Checked in Pins ?lorem

## Summary of Changes

shared/annex.js runLines splits by view; shared/annex.css ax-fade from index.html's reveal.
