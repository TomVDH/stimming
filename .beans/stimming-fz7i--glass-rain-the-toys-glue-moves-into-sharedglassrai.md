---
# stimming-fz7i
title: 'Glass rain: the toys'' glue moves into shared/glassrain.js'
status: todo
type: task
created_at: 2026-12-06T19:39:59Z
updated_at: 2026-12-06T19:39:59Z
parent: stimming-3s8z
---

Tom, 2026-12-06: "the purpose of this shared module is to give the fidelity we already have in toys right now"; "Both, card first" (his yes for this shared/ change).

glassrain.js holds only the drops and the fog pattern. Each toy holds the rest: speed to run angle, flow, trail, stick and strip; the fog blend with bokeh; tint, contact and rim. FX lab's card copies Train Ride's lines to match it.

- [ ] grDrive(): Train Ride's runFlow() on the CPU (speed to m, flow, tl0, stick, strip)
- [ ] grPane(): Train Ride's glass blend in GLSL (fog, bokeh mix, tint, contact, veil, rim, glint), room terms passed in
- [ ] tests/glassrain.test.mjs for grDrive()
- [ ] FX lab card calls the module, not its copy
- [ ] Train Ride adopts it in its own chat, with a same-frame check
- [ ] Tom's look
