---
# stimming-sluc
title: 'Shader bench: rename the FX lab, one standard for how modules connect'
status: in-progress
type: epic
priority: normal
created_at: 2026-12-25T01:56:13Z
updated_at: 2026-12-28T10:05:59Z
---

Tom, 2026-12-24: 'We will be renaming the FX card shared bench ... to the shader bench. This will just be a very interconnected set of modules, shader modules that can be combined to create effects ... we still haven't quite standardized how ... several shader modules who are often known to work together, how do they click together? What is their interoperability? How to keep things optional'.

Plan approved by Tom, 2026-12-24. Sits beside stimming-vmj5 (FX ONE) and stimming-vqjw (Environment system).

Tom's answers: full rename with a redirect; Sky and weather is the first system; words are bench, card, module, system; a Wiring tab with facts only, guides in docs/guides/.

- [x] 1 Rename fxlab/ to shaderbench/ (gate: clean fxlab/ in the main checkout)
- [x] 2 Standard text: Signals, Systems, Module shape, Wiring tab, WebGPU first, card layout
- [x] 3 Types and test: shared/signals.ts, FxSpec fields, FxSystem
- [x] 4 Sky and weather fronts get role, takes, gives, partners (daytime, weather, clouddeck, sea, precip, glass; fog, lake and cloud light wait for a check of their calls)
- [x] 5 shared/system-skyweather.ts with systemRows() and a test
- [ ] 6 Wiring tab on the bench (stimming-wykk, built and pushed). Tom looks
- [ ] 7 Systems view; All together retires. Tom looks
- [ ] 8 Guides and the module reference
- [ ] 9 Tidy the bench
- [ ] 10 Next systems, one at a time, each after Tom's yes

## Tom by voice, 2026-12-24
'there is a bunch of cards that are kind of confusing ... old effects. There's a lot of things that get written in WebGL first. But we are trying to target a web GPU first, and then we work down to WebGL ... We need sensible names for shared effects. That are comprised of several modules working together. We need a proper standardization of how the layout of any of the card pages is. Including diagrams'.
In the standard now: WebGPU first, system names, the card layout with a Wiring diagram. Open: which old cards to retire or mark (a list for Tom).

## Cleanup (Tom, 2026-12-24)

Tom: "You need to do a full cleanup through this entire thing ... We need to redo the UI and UX of the shader cards themselves. The controls need to be standardized. The information for the controls or the tooltips need to be clean, concise, non-sloppy ... this needs to be an immensely clean and reusable collection of shaders for the creation of these type of dioramas. And we need to document this properly with code samples ... We need to make this at the project level paramount."

- [x] The rule at project level: AGENTS.md (Paramount), CLAUDE.md (Shaders)
- [x] Controls standard, draft: docs/standards/shared-fx.md
- [x] Guide with code samples: docs/guides/shader-bench.md
- [x] All 18 live chats asked to finish or report their shader work
- [ ] The child tasks: words and units, tips, card layout, old cards, wiring on every front, helpers

East Van View, stimming-86ia (feature/stimming-fyt4): Tom approved Leaf cards on Surfaces. Plan: bake a leafy twig from the saved Blender scene, use the sun signal for the rim, expose the controls in the same front, Wiring, bench and View Dev sheet. No change to other surfaces.

East Van (stimming-ivh5): Tom approved weather authoring on the Sky and weather card with shared Auto and Manual controls, preset export and East Van as first integration. Starting on feature/stimming-fyt4. Keep module APIs and optional effects.


Sky and weather, stimming-cxyx: shared timed Storm and Fog sequences, opt-in on the bench and in East Van Dev. Existing shader modules stay unchanged.
