---
# stimming-ncdu
title: 'Shader bench: retire the Bloom, grade and depth of field card (post3)'
status: completed
type: task
priority: normal
created_at: 2026-12-27T07:02:47Z
updated_at: 2026-12-27T07:27:20Z
parent: stimming-sluc
---

Tom, 2026-12-26: 'Retire the card'. The card repeats Glow, Film, Grade and Bokeh; the Picture chain card does its job. The module file stays: 8 toys load it.

- [x] The card leaves BENCH, the home and the picker; its tile goes
- [x] The docs name no post3 card (the system keeps the module: see the summary)
- [x] Tests and docs/reference follow

## Summary of Changes

- Gone: the card in `cards.js`, `shaderbench/postbench.js`, its Albedo hook (`posted`, `throughPost`), its tile. The bench has 44 cards.
- Kept: `shared/three-post.ts`, its front `THREEPOST_FX`, and its place in the Picture chain system (`post3` in `shared/system-picture.ts`). 8 toys load the module, and a toy can still join it to the system. No `shared/` file changed.
- An old link `?m=post3` opens the Picture chain card (`JOINED` in `index.html`).
- Two test rules said that each module of a system has a card. Each now names `post3` as the one module with no card, with the reason; the wiring test fails if the card comes back while it is still on the list.
- `docs/standards/shared-fx.md`: the `three-post.ts` row says the card is retired. `docs/reference/modules.md` and `shader-use.md` are written again.
- Seen in the pane: the home has 44 tiles and no broken picture; the Picture chain box names the module as plain text; `?m=post3` lands on Picture chain.
- Not mine, seen in the type check: `shaderbench/scenes/throughgl.ts` line 109, the rain values hold a string in a number record.
