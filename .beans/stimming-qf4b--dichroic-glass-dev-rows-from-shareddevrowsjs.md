---
# stimming-qf4b
title: 'Dichroic glass: Dev rows from shared/devrows.js'
status: todo
type: task
priority: normal
tags:
    - toy:dichroic
created_at: 2026-11-30T08:47:07Z
updated_at: 2026-12-14T20:07:22Z
parent: stimming-5dri
---


Move Dichroic glass's Dev rows for shared modules onto shared/devrows.js. Parent: stimming-5dri. Reference: Wires (wires/main.js).

Modules this toy loads: Glow.

- [ ] Map each module argument the toy passes to a row: moduleRows('<mod>', values, redraw, { only, call, range })
- [ ] Toy rows first, in toy-named groups; module groups after, named as the module
- [ ] readRows(ui, mod, values) after initPage
- [ ] Same frame at defaults; Tom looks live before commit
