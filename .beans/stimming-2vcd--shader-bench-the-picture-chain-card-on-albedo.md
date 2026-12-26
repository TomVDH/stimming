---
# stimming-2vcd
title: 'Shader bench: the Picture chain card, on Albedo'
status: completed
type: task
priority: normal
created_at: 2026-12-26T10:46:40Z
updated_at: 2026-12-26T11:03:33Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Build the card'. A Systems card for the Picture chain (shared/system-picture.ts) on Albedo, like the Sky and weather card.

- [x] scenes/through.ts: throughPicture, the grade, Film and the lens lights joined to makePicture()
- [x] albedobench.js and cards.js: the card, its roots and one switch for each module
- [x] scenes/index.ts, docs and tests
- [x] Check in the pane

## Summary of Changes

- `shaderbench/scenes/through.ts`: `throughPicture`. The grade (`grade-tsl.ts`), Film (`film-tsl.ts`, with `glass`) and the lens lights (`lenslights.ts`) join `makePicture()` by their switches. A pass loads on its first switch.
- The key light is the scene’s own sun, and night follows that sun. Night exposure is the card’s recipe.
- Card `picture` in the Systems family; `off` is all three switches off.
- Wiring: a module that takes no signal (Film) shows in the diagram as read by the system. A long name is cut in its box.
- `tests/fx-standard.test.mjs`: `picture` joins the owed Toys list, since no toy joins the system yet.
- Seen in the pane on WebGPU and on the WebGL2 backend.

Not on the card: Bokeh, Glow and the three 0.170 grade (the grain hand-over).
