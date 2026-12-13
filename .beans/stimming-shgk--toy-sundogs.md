---
# stimming-shgk
title: 'Toy: Sundogs'
status: todo
type: feature
priority: normal
created_at: 2026-12-13T10:24:16Z
updated_at: 2026-12-13T11:45:39Z
---

Idea 345, size S. Tilt the ice crystals; halos and sundogs form.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [ ] Ask Tom the opening questions
- [ ] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (draft, 2026-12-13; nothing built)

- **Look:** low winter sun over a pale cold sky (Atmosphere sky, `shared/atmosphere.js` + `air.js`). A 22 degree halo, two sundogs (red inner edge, blue-white tail), the parhelic circle, the upper tangent arc. Diamond dust sparkles near the eye. Refs: WMO Cloud Atlas halo plates, atoptics.co.uk (Fairbanks display, sun 11 degrees).
- **Time-based idea:** the sun climbs. As it rises the tangent arc opens from a V to wings, then merges into the circumscribed halo; the sundogs drift out from the 22 degree ring. One drag or wheel sets the sun height; the display rebuilds live.
- **Interaction:** drag on the stage tilts the crystal mix. Plates (flat, wobble small) give sundogs; columns give the tangent arcs; random give the plain ring. Bar: Crystals (Plates, Columns, Random, Mix), Sun height slider, Dust thickness in Settings.
- **Technique:** Shader stack, raw WebGL2, TypeScript. A CPU Monte Carlo ray trace through hexagonal prisms (60 and 90 degree paths) bakes a halo map per crystal mix and sun height into a small float texture; the fragment shader adds it over the sky with dispersion per wavelength. Rebake on change only; idle sleeps.
- **Reuse:** `shared/gl.js`, `atmosphere.js`/`air.js`, `sunmoon.js` (sun disc), Signal Stim bar. No new library.
- **Budget:** well under 2.5 MB; all procedural.
- **Risks:** bake cost on phones (cap rays, bake in a worker or across frames); faint arcs reading as noise (tone-map the map); overlap with Double rainbow, Green flash and Night-shining clouds (same sky family, sibling sessions): share the sky, keep each toy's idea distinct.

- **three.js skills (Tom, 2026-12-13):** read threejs-shaders. The plan stays raw WebGL2 (no renderer change). Taken from it: keep the halo map and sky in linear light, tone-map and encode once at the end, store the bake as a float texture sampled with texture(). If Tom picks three.js later, halos go in a ShaderMaterial ending in the tonemapping and colorspace includes.
