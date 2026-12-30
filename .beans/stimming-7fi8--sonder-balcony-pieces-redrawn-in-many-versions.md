---
# stimming-7fi8
title: 'Sonder: balcony pieces redrawn in many versions'
status: in-progress
type: task
tags:
    - toy:sonder
created_at: 2026-12-19T20:12:47Z
updated_at: 2026-12-19T20:12:47Z
parent: stimming-yl9h
---

Tom, 2026-12-19: 'Balcony pieces'. Redraw every balcony piece in several versions and add new kinds, on the contact sheet first.

- [x] Every old balcony piece redrawn in several versions, and nine new kinds (`near/balcony.js`)
- [x] All of them on the contact sheet, through `sheet-patch.js`
- [x] A test for widths, bounds and vertex counts
- [ ] Tom looks
- [x] The towers draw them (`vancouver.js`), cut into bands of floors
- [ ] Frame time: Tom measures it by hand later (Tom, 2026-12-19)
- [ ] A lighter version for towers further away, if the frame time asks for it

## Notes

- The pieces on one tower go from 129,000 to 663,000 triangles (point) and from 179,000 to 948,000 (slim).
- `BALCONY` holds each kind's odds and width; the builder reads both.
