---
# stimming-nb95
title: 'Sonder: graceful loading, a light room shader first and the full one after'
status: todo
type: task
priority: high
created_at: 2026-12-17T09:04:23Z
updated_at: 2026-12-17T09:04:23Z
parent: stimming-msj1
blocked_by:
    - stimming-r8fn
---

After the double compile is gone, one room shader still costs about 18 s cold on D3D11. Target to agree with Tom: something worth looking at within 3 s, cold, on Windows.

- [ ] Find which parts of the room shader cost the compile time (furniture loops, props, figures, TV, finds)
- [ ] Draw the tower first with a small room shader (walls, light, curtains), then change to the full one when it is ready, with no visible jump
- [ ] Split rare things (shops, offices, finds) out of the program every window runs, if the split pays
- [ ] The opening shot waits for the full shader on its own window only
- [ ] No single main-thread block over 50 ms after the first frame
- [ ] Cold and warm rows for high, medium and low
