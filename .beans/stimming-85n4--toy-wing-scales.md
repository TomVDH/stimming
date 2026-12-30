---
# stimming-85n4
title: 'Toy: Wing scales'
status: in-progress
type: feature
priority: normal
tags:
    - toy:wingscales
created_at: 2026-12-13T10:25:02Z
updated_at: 2026-12-13T10:57:43Z
---

Idea 327, size M. Zoom from wing to scale to ridge; the blue is structure.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [x] Ask Tom the opening questions
- [x] Open reference photos
- [ ] Build an MVP and show it early
  - [x] Step 1: the scale-to-ridge zoom, colour from the shelf stack
  - [x] Step 2: the wing stop above the scales
  - [ ] Step 3: the drop: the gaps fill, blue turns green, then dries
- [ ] Tom reviews

## Plan (proposal, 2026-12-13; Tom has not approved it)

Not built. Stack type: Shader (raw WebGL2, `shared/gl.js`). Lab.

**The idea in time.** A drop lands on the blue wing. Where it soaks in, the blue turns green.
It dries from the edge inward and the blue comes back. No paint changes: only the gaps fill.

**Look.** One continuous dive on a black ground, no panels.

| Stop | Width seen | What shows |
|---|---|---|
| Wing | 7 cm | One blue wing, black margin; tilt moves a hard metallic flash |
| Scales | 1 mm | Rows of overlapping tiles, like roof slates, each a little askew |
| Scale | 150 µm | One tile with fine length-wise ridges, torn tip |
| Ridge | 3 µm | Cut ridges: little fir trees of thin shelves; light bounces off each shelf |

A small scale bar names the width. At the ridge, the shelves and gaps set the colour you see.

**Interaction.** Wheel or pinch: one zoom. Drag: tilt (blue shifts to violet). Click or Space: a drop. R: reset.

**Technique.** One full-screen fragment shader, procedural, one level of detail per stop, blended by zoom in local coordinates.
Colour: multilayer reflectance computed from shelf thickness, gap, angle and gap medium, baked to a small LUT.
Check: chitin n 1.56 at about 70 nm, gap 130 nm: air peaks near 480 nm; ethanol (n 1.36) near 570 nm.
The drop is a small height field or analytic spreading front on the wing.

**Reuse.** `shared/gl.js`; the zoom rail `shared/catalog/rail.js` (as Deep Field); Deep Field's stop and magnet feel (copy, not shared edit);
Observatory's scale bar as a model. No overlap found: Oil slick, Dichroic and Opal are thin-film or gem looks; none zooms into a structure. No butterfly toy.

**Budget.** No image assets; under 300 KB. One pass; 30 fps on a phone. Sleeps when idle and dry.

**Risks.**
- The dive reads as four slides, not one object. Prove scale to ridge first.
- Ridge lines shimmer at mid zoom: filter by pixel footprint.
- A drawn wing looks flat or cartoonish next to the micro stops. It needs reference passes.
- The pure blue clips in sRGB.
- A real drop on a Morpho beads; it is ethanol that soaks in. Call it a drop of spirit.

**References** (viewed, not downloaded): Wikimedia Commons "Transition of scales color on a butterfly wing",
"Butterfly magnification series collage", "SEM image of a Peacock wing, slant view 3", "Escama de ala de mariposa SEM",
"Morpho butterfly scale christmas tree multilayer" (cross-section). Physics: PMC4841846; Sci. Reports srep05591 (ethanol shifts the peak).

## Open questions for Tom

1. Is the drop (blue turns green, dries back) the idea? Tom, 2026-12-13: "Yes, the drop".
2. A true Morpho wing, or an invented butterfly? Tom, 2026-12-13: "True Morpho".
3. At the ridge: a clean cut diagram in colour, or a grey electron-microscope look? Tom, 2026-12-13: "Colour cut".
