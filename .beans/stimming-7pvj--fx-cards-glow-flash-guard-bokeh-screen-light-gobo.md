---
# stimming-7pvj
title: 'FX cards: Glow, Flash guard, Bokeh, Screen light, Gobo and Three post to the Film standard'
status: in-progress
type: task
priority: normal
created_at: 2026-12-22T07:08:02Z
updated_at: 2026-12-22T07:17:15Z
parent: stimming-ntro
---

Tom, 2026-12-22: "we want all cards to be standardized with renewed UI, grouping and proper standaridzation originating from the Film FX Card", then "Go to all".

- [x] A front for each module: glow-fx, bokeh-fx, screenlight-fx, gobo-fx, threepost-fx, and Flash guard's in its own file
- [x] Screen GI and Screen reflections become one Screen light card
- [x] The six cards wear the Dev sheet, with a Reset for each group
- [x] Figures: Glow's bright pass and mip weights, Bokeh's disc and blur by distance
- [x] The Scene pick is a button row on every card that opens on Albedo
- [x] Docs, tests, a look in the pane
- [ ] Tom's look

## Notes

- Glow on Star Chart now shows the toy's own falloff (0.4) and knee (0.5). The rows had neither.
- Screen light runs both halves, which needs 40 bytes a pixel on WebGPU. The bench asks for it, as Dépanneur does.
