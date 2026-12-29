---
# stimming-rk7n
title: 'Sonder: many more light fixtures'
status: in-progress
type: task
tags:
    - toy:sonder
created_at: 2026-12-19T21:15:46Z
updated_at: 2026-12-19T21:15:46Z
parent: stimming-yl9h
---

Tom, 2026-12-19: 'Light fixtures first'. Add many fixtures to the contact sheet: pendants, ceiling lights, wall lights, standing lamps and neon signs. Drawn from data by one loop, so a new fixture costs no shader code.

- [x] Fixtures as data with one painter (`near/lamps.js`), each with its own light on the room
- [x] Pendants, ceiling lights, wall lights, standing lamps, neon signs on the contact sheet
- [x] A test for budget, size and cells
- [ ] Tom looks
- [x] Rooms pick from them (`layout.js`: a place for each kind)
- [ ] Frame time: Tom measures it by hand later (Tom, 2026-12-19)

## Notes

- Living rooms and bedrooms compile the painter. Street rooms and offices do not.
- `LIGHTS` in `layout.js` says which fixtures a warm, a cool and a dim room may take.
