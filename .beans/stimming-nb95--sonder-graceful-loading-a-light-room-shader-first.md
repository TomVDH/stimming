---
# stimming-nb95
title: 'Sonder: graceful loading, a light room shader first and the full one after'
status: in-progress
type: task
priority: high
tags:
    - toy:sonder
created_at: 2026-12-17T09:04:23Z
updated_at: 2026-12-17T10:04:16Z
parent: stimming-msj1
blocked_by:
    - stimming-r8fn
---

After the double compile is gone, one room shader still costs about 18 s cold on D3D11. Target to agree with Tom: something worth looking at within 3 s, cold, on Windows.

- [x] Find which parts of the room shader cost the compile time (furniture loops, props, figures, TV, finds)
- [x] Draw the tower first with a small room shader (walls, light, curtains), then change to the full one when it is ready, with no visible jump
- [ ] Split rare things (shops, offices, finds) out of the program every window runs, if the split pays
- [x] The opening shot waits for the full shader on its own window only
- [ ] No single main-thread block over 50 ms after the first frame
- [ ] Cold and warm rows for high, medium and low

## Done, 2026-12-17 (RTX 3070, D3D11, cold)
- Full room shader alone: 25.9 s to 14.8 s. About 9 s was rmFurnish writing to an array at a running index; the sets now have fixed places. 14 of 20 flat props had no use and are out. The contact loop is called once.
- First picture 3.8 to 4.5 s with the light rooms (was 26 s). Full rooms dissolve in at 16.6 to 17.5 s. Warm 3.2 s, straight to the full rooms.
- A resize during the load showed the held tower and froze the page for the whole compile (15.4 s in getProgramInfoLog). Fixed with held.
- Bench, medium, 1291x1161: medians 8.4 to 11.2 ms.
- Target was 3 s; about 1.2 s of it is the wait for a warm cache.

## Left
- The parts split: small things and glow things cost about 4 s of the 14.8 s.
- Blocks over 50 ms after the first frame, and cold and warm rows for high and low, are not measured.
