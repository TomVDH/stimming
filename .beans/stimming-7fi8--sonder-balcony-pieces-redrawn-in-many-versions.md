---
# stimming-7fi8
title: 'Sonder: balcony pieces redrawn in many versions'
status: in-progress
type: task
created_at: 2026-12-19T20:12:47Z
updated_at: 2026-12-19T20:12:47Z
parent: stimming-yl9h
---

Tom, 2026-12-19: 'Balcony pieces'. Redraw every balcony piece in several versions and add new kinds, on the contact sheet first.

- [x] Every old balcony piece redrawn in several versions, and nine new kinds (`near/balcony.js`)
- [x] All of them on the contact sheet, through `sheet-patch.js`
- [x] A test for widths, bounds and vertex counts
- [ ] Tom looks
- [ ] The towers draw them (`vancouver.js`), with a frame time before and after

## Notes

- In the towers as they are, the pieces on one tower go from 129,000 to 663,000 triangles (point) and from 179,000 to 948,000 (slim). Wiring needs a lighter version for the towers that stand further away.
- The kinds that are new to the towers need their odds in the builder's `KINDS` and their widths in `SIZE`; `BALCONY` holds both.
