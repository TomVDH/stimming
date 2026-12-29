---
# stimming-ij8k
title: 'Sonder: light fixtures redone in 3D, two at a time'
status: in-progress
type: task
priority: normal
tags:
    - toy:sonder
created_at: 2026-12-17T18:53:50Z
updated_at: 2026-12-17T19:54:29Z
parent: stimming-msj1
---

Tom, 2026-12-17: 'I want to redo all the light fixtures -- 2 by 2'. Each fixture becomes a ray-traced 3D shape in the room shader, with its own material and throw of light. Tom sees each pair on the contact sheet before the next.

- [x] Globe pendant, drum pendant
- [x] Cluster of three, chandelier
- [x] Cone pendant, paper lantern
- [x] Bare bulb, downlights
- [x] Track spots, flush ceiling light
- [x] Cove strip, under-cabinet strip
- [x] Arc lamp, tripod lamp
- [x] Table lamp, desk lamp
- [x] Fairy lights, grow light
- [x] Neon ring
- [x] Check in the tower: frame time and load time
- [ ] Cut the full room's compile time

Tom, 2026-12-17: check on the contact sheet only, until the whole light category is done. Then check in the tower: frame time and load time against c361a6bab.

Sheet ready from a cold shader: 9.9 s before the 3D lamps (one run), 14.3 and 13.3 s with six lamps. The pendant call sits outside the card loop; inside it, the same six took 28 s.

With eight fixtures the sheet is ready in 14.4 and 14.7 s from a cold shader.

With ten fixtures the sheet is ready in 15.1 to 15.2 s from a cold shader. A large room's second ceiling light now uses the same dish.

With twelve fixtures the sheet is ready in 16.0 and 18.6 s from a cold shader. Cut the compile time before the tower check.

With fourteen fixtures the sheet is ready in 13.8 and 13.7 s from a cold shader: the fixture light compiles once, and figures and cards take a plain lamp light.

With sixteen fixtures the sheet is ready in 20.6 and 13.1 s from a cold shader. The flat lamp code is gone.

Tower, corner, 1524x984, old lights against new (median ms): tight room 7.9 and 7.5, 560 mm 10.5 and 10.4, 250 mm 11.3 and 10.9, wide 12.1 and 12.0, street 10.3 and 10.2. First picture 5.1 and 5.3 s. Bench done at 28.9 and 41.1 s from a cold shader, one run each: the full room arrives later.
