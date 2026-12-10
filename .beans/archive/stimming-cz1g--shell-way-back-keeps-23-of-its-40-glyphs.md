---
# stimming-cz1g
title: 'Shell: way back keeps 23 of its 40 glyphs'
status: completed
type: task
priority: normal
created_at: 2026-12-06T22:56:10Z
updated_at: 2026-12-06T22:56:41Z
parent: stimming-wr49
---

Tom, 2026-12-06: "we will eliminate 39, 38, 36, 34, 35, 30, 27, 28, 29, 24, 23, 16, 14, 15, 12, 11, 9".

- [x] Cut the 17 glyphs from shared/glyphs.js
- [x] Docs that say forty: DESIGN.md, docs/plans/bar-v3.md, docs/plans/annex.md
- [x] Check the way back live

## Summary of Changes

shared/glyphs.js keeps 23 glyphs: the eight polygons and the ring, the fat 4-point and 8-point stars, the 8-ray asterisk, the five nested shapes, hourglass, bowtie, wave, zigzag, spiral and four rings. wayback.js and annex.js read the length, so no other code changes. Docs updated. Checked on Pop field: the way back draws from the new set; console clean.
