---
# stimming-hsfn
title: 'Toy: Green flash'
status: todo
type: feature
priority: normal
created_at: 2026-12-13T10:23:54Z
updated_at: 2026-12-13T11:44:12Z
---

Idea 348, size S. The setting sun flattens, splits and ends in green.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [ ] Ask Tom the opening questions
- [x] Open reference photos (Wikipedia stages read; pane hidden, view images with Tom)
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (draft, not built)

**Look.** A low sea horizon at sunset, through a long lens. The sun sinks. Near the line it flattens, its rim goes red below and green above, and a mirage slices it into stacked strips (omega and "vase" shapes). The last sliver breaks off and holds pure green for one or two seconds. Then dusk.

**Interaction (one time-based idea).** The sun sets by itself over about 40 s; drag it to scrub. One knob, the air layer: drag across the horizon to move the warm or cold layer, which picks the mirage (omega, mock mirage, plain flatten). Space replays the last ten seconds. A rare clear set gives blue.

**Technique.** Shader stack type, raw WebGL2 on `shared/gl.js`. Per screen row, trace back through a 1D refraction profile to the sun row it sees: flattening, strips and the split come from one function. Three colour bands, each with its own refraction offset and extinction, make the green top rim and drop the blue.

**Reuse.** `shared/gl.js`, `fitCanvas`, `whenVisible`; `shared/daytime.js` for dusk tint; `shared/environment.js` (sky, water, glow, grade) only if Tom wants the full sea. Close toys: Window seat, Desert eclipse, Prism. None does the mirage.

**Budget.** Under 0.5 MB, no assets, no new library. TypeScript from the first commit (`greenflash/src/`).

**Risks.** The green must read as real, not a filter: telephoto feel and correct 1 to 2 s timing. Row maths must stay stable on phones. The environment runner may be heavy for a size S toy.

**Skills (threejs-shaders, 2026-12-13).** The plan stays raw WebGL2, so most of the skill (ShaderMaterial, TSL) does not apply. Taken from it: keep sun and sky in linear light and encode to sRGB once at the end, or the green rim reads dull. Debug the row trace by writing the sampled sun row to the output. If Tom wants three.js, a single unlit full-screen ShaderMaterial carries the same GLSL across.
