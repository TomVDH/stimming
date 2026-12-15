---
# stimming-mu4k
title: 'Prism: first-wave review pass'
status: in-progress
type: feature
priority: normal
tags:
    - toy:prism
created_at: 2026-12-13T20:49:35Z
updated_at: 2026-12-15T00:46:02Z
parent: stimming-e74b
---

Tom's first-wave review asks for Prism (stimming-e74b, Prism section; Duplicates resolved sets the view modes). Plan: one visual change per commit, a screenshot to Tom after each.

- [x] Wireframe to a View bar control (ribbon tray, key W, stored key kept)
- [x] Glass and light blending: linear composite, soft shoulder, glass body tint
- [x] Edge lighting: Fresnel-weighted, tinted by the exit wavelength
- [x] Glass types: crown, flint, dense flint, water, diamond
- [ ] Lamp: slit lamp redesign rejected (Tom, 2026-12-13: 'rly sucks -- bring old back'); old lamp restored
- [x] Object trays with icons: Light, Pieces, View, Glass on the shared ribbon tray
- [x] View: wavelength false colour
- [x] View: refractive index
- [x] View: polarisation (s and p)
- [x] View: intensity heatmap
- [x] Sound redo: soft glass tones by wavelength, no clicks
- [x] Experiments tray: split, recombine, reflect inside, spectrum
- [x] Water drop piece and Rainbow experiment (Tom, 2026-12-13: 'Yes, add it')
- [ ] Edu: one card per experiment, one article on dispersion
- [ ] docs/toys/prism.md and the toys.json version

Shared FX (AGENTS.md Direction, 2026-12-13): the composite uses shared/output.js (ouKnee, ouSrgb, ouDither), not a toy copy. Prism's own bloom chain is older debt: three-post.ts bloomPass is the shared path; a port needs its own bean and Tom's yes. Edge light, view-mode ramps and the heatmap check shared/ first.

- [ ] Ray paths view: bare rays as thin lines, no glow (Tom, 2026-12-13: add it later)

- [x] Lamp: brightness and focus arcs on its ring; the focus point only shows (Tom, 2026-12-13)
- [x] View tray: Waves second, after Lit

## Final slate

Tom, 2026-12-14: 'This toy is now fully complete and is locked from further iterations unless it is user-facing / controls or copy / annex related'. Sealed once the annex is furnished.

Tom, 2026-12-14 (Bar v4 chat): tray icons redrawn 'a bit thinner and more stylised like we have in planetarium'. prism/src/main.ts, uncommitted: one drawing kit (LINE 0.5, HAIR 0.3 in a 16 box; poly, arc, hatch, ticks, hair, block, rayFan). Glass bodies carry a 45 degree hatch on the shade side; mirrors a heavy face with back ticks; lamps a solid block; spectrum fans are hairs; flame lamps a ring with a dotted inner ring. All 29 tiles in the five trays use it. Build and prism type check pass; seen in the pane at 1501 px. Not checked: phone tile sizes, the drag-out ghost of a piece tile.

Tom, 2026-12-14 (Bar v4 chat; Tom: 'a direct override to it not being a dedicated toy chat'): the Piece door has a prism icon in place of the plus (PIECE, label on the add action), and Piece leads the bar ahead of Light (a DOM move after the bar mounts; the shell has no order option). Uncommitted in prism/src/main.ts. Tom: 'then this toy was closed and is closed again -- well done on the icons'. Follow-ups have their own beans: hot keys W and R (stimming-85n8), zoom out for more pieces (stimming-pvpy).

Tom, 2026-12-14: 'move glass second -- close out'. Bar order is Piece, Glass, Light, View, Experiment, Reset. Prism is closed again.
