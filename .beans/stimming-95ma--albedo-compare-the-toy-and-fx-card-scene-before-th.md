---
# stimming-95ma
title: 'Albedo: compare the toy and FX card scene before the city, weather and clouds pass'
status: completed
type: task
priority: normal
tags:
    - toy:albedo
created_at: 2026-12-22T20:07:42Z
updated_at: 2026-12-22T20:09:27Z
---

- [x] Open the toy and Albedo FX scene.
- [x] Check the standards and compare city, weather and cloud wiring.
- [x] Recommend one shared first pass for Tom to judge.

## Summary of Changes
Opened the toy, the FX lab scene and the Clouds and Weather cards. Checked docs/standards/shared-fx.md, docs/plans/{fx-front,fxlab-scenes,clouddeck}.md and docs/toys/albedo.md against the code. Both use Edge City seed 2207, with separate facade shaders. At 17:10 the toy maps Weather 0.13 to cover 0.254. The card uses 0.30. Its two backends both draw the TSL deck, while the toy draws the GLSL deck. The Weather card uses the road scene.

NEXT: Tom to approve a shared weather comparison on Albedo first. Use weather() for the matching sky and air values, preserve the calm lab bay and give the Clouds card the toy preset for comparison. Related: stimming-vqjw, stimming-iqo7, stimming-4jra.
