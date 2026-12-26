---
# stimming-6i62
title: 'Shader bench: the Wet pane card, on Albedo'
status: completed
type: task
priority: normal
created_at: 2026-12-26T11:25:41Z
updated_at: 2026-12-26T11:32:29Z
parent: stimming-sluc
---

Tom, 2026-12-26: "Wet pane card". A Systems card for shared/system-wetpane.ts on Albedo.

- [x] throughWetPane in shaderbench/scenes/throughgl.ts
- [x] Card wetpane in cards.js, albedobench.js, scenes/index.ts
- [x] Check in the pane
- [x] Tests, stackaudit, references, docs

## Summary of Changes

- `shaderbench/scenes/throughgl.ts`: `throughWetPane`. `makeWetPane()` on the scene’s weather; Modules joins Pane drops or the Simulated pane, one at a time.
- Card `wetpane` (Systems, Albedo, WebGL2): the weather roots, Vehicle speed (the system’s `speed`) and Shelter (its `rain`). The readout shows the rain, the water the pane holds, the air speed and the joined count.
- `bench.js`: the simulated pane takes `simFog`, the mist’s limit from a system.
- Owed: `toys: wetpane` in `tests/fx-standard.test.mjs`; no toy joins the system yet.
- Seen in the pane: both panes draw; from Storm to Fair the water falls 0.84, 0.39, 0.09 while the pane dries.
