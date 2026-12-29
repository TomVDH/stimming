---
# stimming-j4sj
title: 'Fog horn: Dev rows from shared/devrows.js'
status: todo
type: task
priority: low
tags:
    - toy:foghorn
created_at: 2026-11-30T08:47:09Z
updated_at: 2026-12-14T20:12:59Z
parent: stimming-5dri
---


Move Fog horn's Dev rows for shared modules onto shared/devrows.js. Parent: stimming-5dri. Reference: Wires (wires/main.js).

Modules this toy loads: Glow, Grade, Output, Flare, Daytime, Sky, Water.

- [ ] Map each module argument the toy passes to a row: moduleRows('<mod>', values, redraw, { only, call, range })
- [ ] Toy rows first, in toy-named groups; module groups after, named as the module
- [ ] readRows(ui, mod, values) after initPage
- [ ] Same frame at defaults; Tom looks live before commit
