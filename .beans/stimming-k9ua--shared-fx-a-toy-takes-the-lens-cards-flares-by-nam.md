---
# stimming-k9ua
title: 'Shared FX: a toy takes the Lens card''s flares by name, in Lively and Film'
status: completed
type: feature
created_at: 2026-12-23T06:36:15Z
updated_at: 2026-12-23T06:36:15Z
parent: stimming-vmj5
---

Tom, 2026-12-22: "we are addressling lens flares and how our toys currently make use of that moduel, shwehter its hared enough and whether our presets and impleentation model is easy apowerful and good looking enough".

Audit: no toy draws the traced flare. About 14 toys draw the old formulas in `shared/flare.js` and 5 draw their own. The styles live only in `fxlab/`. Film draws the lens, and Film runs only in Look: Film. Follows `stimming-icuc`.

Tom's choices, 2026-12-22: the flare draws in both looks; Flare stack goes first.

- [x] `shared/lens-styles.ts`: the card's styles, by id
- [x] Film draws the lens alone when Film is off (option `glass`)
- [x] `shared/lenslights.ts`: one call for a toy's lights
- [x] A style and values per light in `FX_PRESETS`, with Dev rows and Copy FX
- [x] The Lens card counts toys that draw a flare, and finds the own copies
- [x] Tests, docs

## Notes

- The lens stage alone: 1.6 ms of GPU time at 2560 by 1440 on the Mac (median of 60). The pane was hidden, so this is a rough number.
- Card count: 14 toys draw a flare, 1 of them through the shared lens. 5 toys have their own copy.
- `fxlab/data.json`: only the `flare.js` and `lens-fx.js` records are new. A full `--write` also counts Dev-only imports for other modules.
- Known, minor: the Frame wash fades with its light at the frame edge. On a narrow phone screen in cut V3, Flare stack's blast shows almost no wash. The blast is a Dev tool.

## Summary of Changes

A toy names a light with `lensLights()` and gives it a style from the Lens card. Film draws the flare in both looks (`glass: true`). Each light's values stand in `FX_PRESETS` and in the Dev sheet. Flare stack's pilot flame and blast are the first callers (stimming-5fpn). Merged by pull request 244.
