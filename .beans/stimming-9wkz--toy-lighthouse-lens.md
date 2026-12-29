---
# stimming-9wkz
title: 'Toy: Lighthouse lens'
status: todo
type: feature
priority: normal
tags:
    - toy:observatory
created_at: 2026-12-13T10:15:34Z
updated_at: 2026-12-13T11:44:26Z
---

Idea 330, size M. A giant glass lens turns; beams sweep the dark. atmosphere.js is a likely reuse.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [ ] Ask Tom the opening questions
- [ ] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (draft, 2026-12-13, not built)

Reference: Wikimedia Commons, first-order lenses (Point Arena, Makapuu, museum lenses). A beehive about 3.7 m tall: a dioptric belt of bullseye panels round the middle, catadioptric prism rings above and below, a brass frame, a green cast-iron pedestal. A flashing lens turns on a mercury bath; each bullseye throws one beam.

- **Look.** One strong time idea: one night from dusk to dawn in about 4 minutes. At dusk the keeper lights the lamp; the bullseye beams start to sweep the sea fog. At dawn the lamp goes out and the glass goes dull gold. Camera close on the lantern room, sea and coast behind.
- **Interaction.** Drag turns the lens by hand; let go and the clockwork takes it back. Space winds the clockwork (the turn slows as it runs down). Hold to scrub the hour.
- **Technique.** Stack type Environment (raw WebGL2 on `shared/environment.js`): sky, water, fog and glow come free. Lens in the fragment shader: a faceted cylinder SDF with fake refraction of a lamp core; beams as cones marched through the fog density. Fallback if the glass reads cheap: Scene (three.js 0.170) with MeshPhysicalMaterial (transmission 1, ior 1.5, thickness, a little dispersion), one shared material for every prism ring, beams as additive cones with depthWrite off. The threejs skills target r186; check each call against the pinned 0.170.
- **Reuse.** `environment.js` (sky, water, flare, glow, grade), `atmosphere.js` and `daytime.js` for the hour and the sky, `fire.js` smoke shading for any fog volume near the lantern. Read only, change nothing. For glass, read `observatory/src/world/hero-glass.ts`, `prism/` and `rosewindow/` first.
- **Budget.** Size M; under 2.5 MB, all procedural. Idle sleep after 60 s; reduced motion drops the clock and holds the beam still.
- **Risks.** Faceted glass that reads as real at 30 fps on phones; beam cones in fog on the Windows shader compiler; the 4-minute night against idle sleep.

## Questions for Tom

1. The night clock (dusk to dawn in about 4 minutes): yes, or a fixed night?
2. View: outside the lantern from a gallery, or inside the lantern room beside the glass?
3. Sound: a slow clockwork tick and the sea, muted by default. Yes?
