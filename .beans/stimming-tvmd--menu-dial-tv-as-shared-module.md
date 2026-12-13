---
# stimming-tvmd
title: 'Menu: the dial TV (still, loop, static) as its own module, for series pages'
status: in-progress
type: task
created_at: 2026-12-13T09:07:00Z
updated_at: 2026-12-13T09:07:00Z
---

Tom, 2026-12-13 (decision card): lift the dial's TV to shared, so series pages show the same TV.
Tom: the series page is a grid or list with the preview shown beside it; the dial UI may retire.
The TV moves out of shared/menu/dial.ts into shared/menu/crt.ts. The dial keeps the same look and timing.

- [x] shared/menu/crt.ts: makeCRT(host, clock, options); the dial passes its menu clock
- [x] The dial looks and behaves the same (headless capture before and after)
- [x] serieslab/series.html: a TV panel beside the grid (bean stimming-scpg)
- [x] A soft shape (no round mask) for the series page; the dial keeps the round tube
- [x] npm run check and npm test pass
