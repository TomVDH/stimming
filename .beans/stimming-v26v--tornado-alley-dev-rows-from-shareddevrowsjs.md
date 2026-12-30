---
# stimming-v26v
title: 'Tornado alley: Dev rows from shared/devrows.js'
status: scrapped
type: task
priority: low
tags:
    - toy:tornado
created_at: 2026-11-30T08:47:10Z
updated_at: 2026-12-19T11:46:05Z
parent: stimming-5dri
---


Move Tornado alley's Dev rows for shared modules onto shared/devrows.js. Parent: stimming-5dri. Reference: Wires (wires/main.js).

Modules this toy loads: Glow, Grade, Output, Flare, Sky, Water.

- [ ] Map each module argument the toy passes to a row: moduleRows('<mod>', values, redraw, { only, call, range })
- [ ] Toy rows first, in toy-named groups; module groups after, named as the module
- [ ] readRows(ui, mod, values) after initPage
- [ ] Same frame at defaults; Tom looks live before commit

## Reasons for Scrapping

Folded into stimming-81l4, one list for every toy (Tom, 2026-12-19). Rows now live with each module, not in shared/devrows.js.
