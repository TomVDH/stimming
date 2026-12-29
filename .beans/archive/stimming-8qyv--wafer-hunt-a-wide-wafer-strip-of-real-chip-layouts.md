---
# stimming-8qyv
title: 'Wafer hunt: a wide wafer strip of real chip layouts with hidden doodles (Lab)'
status: completed
type: task
priority: normal
tags:
    - toy:wafer
created_at: 2026-11-27T19:51:16Z
updated_at: 2026-12-14T20:06:10Z
---


Tom (2026-11-27): improve on the agy and Kimi Doodle Hunt builds. A long, wide, expansive semiconductor field based on actual chips, with doodles hidden in it. Pick: a wafer strip with real-layout hero dies.

- [x] Fetch and pack the visual6502 6502 layout as the hero die
- [x] Wafer strip: 11 dies, scribe lines, curved wafer edge at both ends
- [x] Generated dies from real floorplan archetypes (pad ring, SRAM, logic, buses)
- [x] Optical-microscope look per layer
- [x] Pan and deep zoom (1x to 400x), smooth and idle-safe
- [x] 10 doodles at true scale, found by zoom and tap, tally
- [x] Shell, intro, toys.json Lab entry, CREDITS row
- [x] QA at 1920, 1280, 375; no console errors



  v2 (Tom 2026-11-27): full round wafer, photoreal brightfield microscope, 15 doodles.

  [x] v2: full 15 x 15 wafer disc with flat, reticle fields, hero dies repeated
  [x] v2: free 2D pan with fling, zoom 1x to 600x, Fit shows the disc
  [x] v2: thin-film interference table, step-edge lines, aluminium grain
  [x] v2: optics post pass (aberration, depth of field, vignette, dust, grain, tone curve)
  [x] v2: 15 doodles redrawn at one line width, dragon and cheetah redone
  [x] v2: QA at 1920 and 375, no console errors, five screenshots in wafer/qa



  v3 (Tom 2026-11-27): realism pass toward real optical die photography.

  [x] v3: metal shading with bevel (bright rim upper left, shadow lower right), grain domains, hillocks, voids
  [x] v3: poly and diffusion dim, mixed toward the field colour, soft-edged, mottled
  [x] v3: dense two-direction M1/M2 routing in logic and analog, finer SRAM lattice
  [x] v3: wafer at 1x: silver mirror, diffraction rainbow band, edge bead, darker dies
  [x] v3: optics: hot spot, softness, hairs, luminance noise; doodles share the metal shading
  [x] v3: side-by-side check against real die photos (done in v4, 2026-11-29)

  v4 (Tom 2026-11-29): refine the procedural look toward real optical die photos. Side-by-side done against a Zeptobars 130 nm die (Commons) and wafer photos.

  [x] v4: 1. exposure and chroma: deep navy field, bright gold top metal, full black-to-white range
  [x] v4: 2. logic at mid zoom: sub-resolution rainbow speckle, not a grey glyph grid
  [x] v4: 3. wide top-metal power straps and a power grid across the core
  [x] v4: 4. wafer at 1x: every die shows its floorplan; hero dies match the others in tone
  [x] v4: 5. metal edges: a dark outline on every wire at deep zoom

  [x] v4: 2b. speckle islands step along the 24 micron cell rows; grain runs along the rows
  [x] v4: 6. one field colour inside cell runs and in the gaps at deep zoom

## Summary of Changes

v4 (2026-11-29), checked side by side against a 130 nm die photo and wafer photos; Tom: the look holds up.
- Camera grade: less lamp correction, saturation, deep blacks, S curve, split tone (navy field, gold metal).
- Logic: cell islands stepped along 24 micron rows, fixed rainbow speckle along the rows, navy field throughout.
- Top-metal power grid: gold straps and a core ring per generated die.
- Zoomed out: blocks average by type, the rainbow tints the dies, far speckle averages to one tone.
- Optics: a dark line about 0.35 microns wide on every step edge past about 100x.

- 2026-11-29 follow-up: the wafer is fully round (no flat) with a margin in the fit view; logic-block gaps are small and scattered, no navy blotches. Tom: keep both.
