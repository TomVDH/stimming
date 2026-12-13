---
# stimming-ld49
title: 'Toy: Digit tubes'
status: todo
type: feature
created_at: 2026-12-13T10:24:38Z
updated_at: 2026-12-13T10:24:38Z
---

Idea 358, size S to M. Glowing wire digits count the time in their mesh cages.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [ ] Ask Tom the opening questions
- [x] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (draft, 2026-12-13, not built)

References: Wikimedia Commons "nixie tube" search (side-view and front-view tubes, a lit 4 in a side-view tube, calculator boards of 12). Seen: ten bent-wire cathodes stacked front to back, a hex mesh anode in front, orange glow that hugs only the lit wire, the dark wires grey and visible behind it, a getter mirror at the dome, pins and a mica spacer at the base.

- **Look**: a row of six side-view tubes on a dark desk. One warm practical glow, no wall-to-wall neon. The lit digit sits at its own depth in the stack, so digits step forward and back. Dark wires catch the glow of the lit one through the mesh.
- **Time idea (one strong idea)**: the tubes show the clock, HH MM SS. Each second change runs a fast cathode sweep on the tube that changes; at the top of each minute every tube runs its full ten-digit cycle (the real anti-poisoning routine).
- **Interaction**: tap a tube to make it flicker through its digits and land on the true digit. Drag across the row for a sweep wave. Space runs the full cycle. A choice for Clock or Timer (count up from a tap).
- **Technique**: Shader stack type, raw WebGL2 on `shared/gl.js`, TypeScript in `<id>/src/`. Digits as SDF strokes (polylines for 0 to 9), the glow as a thin core plus halo through the `shared/glow.js` bloom chain. Glass and mesh as cheap overlays.
- **Reuse**: `neon/` for the hot-core plus halo emission maths, the strike flicker and short afterglow (`update()` time constants), the crackle and click synth. `shared/glow.js` `bloomChain`. No three.js.
- **Budget**: under 150 KB of own files; drifting at 30 fps only while a digit changes; between changes the loop sleeps and wakes once a second (or not at all with reduced motion: digits switch with no sweep).
- **Risks**: a once-a-second wake fights the idle rule (needs Tom's ruling); SDF digit shapes must read as bent wire, not a font; mesh moire on phones; the toy must not look like a clock-kit product shot (skeuomorphic line in PRODUCT.md).

Id proposal: `digittubes`. Size S to M.
