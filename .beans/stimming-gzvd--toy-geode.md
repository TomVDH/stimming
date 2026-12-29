---
# stimming-gzvd
title: 'Toy: Geode'
status: todo
type: feature
priority: normal
tags:
    - toy:opal
created_at: 2026-12-13T10:24:29Z
updated_at: 2026-12-14T20:13:47Z
---

Idea 324, size S to M. Crack it open; turn the crystal hollow in the light.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

## Plan (draft, waits for Tom)

- Id: `geode`. Stack type: Shader (raw WebGL2, TypeScript from `geode/src/`). Lab shelf.
- Look (Wikimedia Commons, "Amethyst-geode 020 7765.jpg" and the museum halves): a dull tan, pitted rind; a thin pale-grey chalcedony rim; inside, a druse of pointed six-sided crystals, clear at the base, violet toward the tips. Points sparkle where a facet meets the light. One stone on a dark cloth under one lamp.
- Distinct from Agate slice: Agate is a thin backlit slice seen flat. Geode is a whole stone seen in 3D, lit from the front, and the hollow is the toy.
- The time idea: the crack. A closed, plain stone. Tap and it cracks along a seam over a few seconds: hairlines, then a split, then the halves part like a book. The first light enters the hollow and the crystals catch it one by one, from the rim inward. After that it is a turn toy.
- Interaction: tap or Space to crack. Drag to turn the open half in the light; the sparkle runs across the points. Reset closes it again with a new stone (new seed, new crack line).
- Technique: one fragment shader, ray-marched SDF. Rind: a lumpy ellipsoid with fbm. Hollow: an inner offset shell. Druse: a Voronoi field on the inner wall, each cell a hexagonal pyramid pointing at the centre, with its own colour and facet normal. The crack: a noise plane cuts the stone; each half moves on a hinge. Sparkle: a sharp facet highlight, plus bloom.
- Reuse: Opal's layout and loop (`opal/src`: main, render, shaders, sound) and its soft-box light and `env()`; Dichroic's lamp drag; `shared/gl.js`, `shared/glow.js` bloom, `shared/stim.js`, `shared/detail.js`. Glass's crack paths are three.js and too big to reuse; borrow only the idea of hairlines first.
- Budget: under 150 KB own files, no textures. 30 fps on a laptop.
- Risks: crystal SDF marching is costly; cap steps and use a cell lookup. Sparkle can flicker at idle; tie it to a stable seed. The druse can look like noise; it needs clear points and a colour step from base to tip.

## Opening questions for Tom

1. Time idea: tap to crack, the light walks into the hollow, then you turn it. Right?
2. Crystal: amethyst, clear quartz, or a new kind per stone?
3. Cracked once and stays open, or close and crack a new one each time?
4. Sound: a stone crack and a soft glassy ring per sparkle, muted by default?
5. Renderer: a raw WebGL2 shader (the plan above), or a three.js 0.170 Scene with instanced crystal meshes?

## Renderer option (from the threejs-shaders skill, 2026-12-13)

- Scene alternative: two rind halves as displaced meshes; the druse as one `InstancedMesh` of hexagonal pyramids (a few thousand) on the inner shell. A `ShaderMaterial` gives the base-to-tip colour and a sharp facet glint; `instanceMatrix` must be applied in the vertex shader.
- Gain: crisp real facets and cheap per-crystal sparkle, with no SDF march cost. The crack becomes two meshes on a hinge.
- Cost: about 170 KB of three.js and a slower start. End each fragment shader with `tonemapping_fragment` and `colorspace_fragment`, or mid-tones go dark.
- Stays on the pinned 0.170 WebGL build. WebGPU and TSL earn nothing here.

- [ ] Ask Tom the opening questions
- [x] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews
