---
# stimming-x2bu
title: 'Toy: Carousel lamp'
status: todo
type: feature
created_at: 2026-12-13T10:24:53Z
updated_at: 2026-12-13T10:24:53Z
---

Idea 342, size S to M. A turning cut-paper lamp sends shapes round the room.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [x] Ask Tom the opening questions
- [x] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (2026-12-13, primed, not built)

**Look.** A dark bedroom corner, seen from inside: two walls, ceiling, a table. A cut-paper drum lamp stands on the table. The walls are the picture; the lamp is small. Warm lamp light, paper glow, soft-edged figures. The figures stretch and bend at the corner and across the ceiling. All figures are original.

**Time idea (Tom, 2026-12-13: "Yes, heat turns it").** Heat turns the drum. Switch on: the bulb warms, the vane wheel on top creeps, then turns. Switch off: the drum coasts down and the light dims like a cooling filament. A nudge or a blow adds speed that dies back to the warm speed.

**Interaction.** Drag the drum to spin or hold it. Tap the switch. Drag the lamp on the table: near a wall the shapes shrink and sharpen, far away they grow and soften. Settings: drum (cut-out set), bulb colour.

**Technique.** Stack type Shader: raw WebGL2, one full-screen pass. Each pixel casts a ray into a box room. Each surface point casts a ray to the bulb, meets the drum cylinder, and samples the cut-out texture at (angle - turn, height). Penumbra: blur by mip level from bulb size and distance. Cut-outs are drawn in code (Canvas 2D paths) into one wrapping mask. The lamp is analytic in the same shader.

**Reuse.** `shared/gl.js`, `fitCanvas`, `whenVisible`, `initPage` with a `bar`, `audioKit` (soft vane tick, switch click). `lanterns/` is a lake with sky lanterns: no code fits. `shared/gobo.js` is leaf-specific: not used.

**Budget.** Well under 200 KB, no assets, no libraries beyond the shell. One pass. 30 fps while turning; sleeps after 60 s. Reduced motion: the drum holds still and turns by drag only.

**Risks.**
- Small cut-outs alias or turn to mush when magnified: mask resolution and penumbra need early judging.
- The look depends on the figure art, more than on the shader.
- Portrait phone shows little wall: the camera needs its own framing.
- "Lighthouse lens" (`stimming-9wkz`) also sweeps light round a dark scene: keep this one indoors and figure-led.

**References seen.** Bing image searches: vintage revolving motion lamps, paper carousel light boxes, nursery projector lamps. Antique drum lamps mostly glow on their own surface; thrown shapes come from pierced shades and projector drums with an open slot per figure.

**Decided (Tom, 2026-12-13: "All three, yes").** Figures: one night chase (moth, heron, paper boat, comet). View: the room corner, lamp small on the table. Id: `carousel`. Stack type: Shader.
