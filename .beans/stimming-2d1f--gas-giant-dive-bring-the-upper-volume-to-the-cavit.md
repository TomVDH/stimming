---
# stimming-2d1f
title: 'Gas giant dive: bring the upper volume to the cavity floor'
status: completed
type: task
priority: normal
tags:
    - toy:gasgiant
created_at: 2026-12-21T04:28:37Z
updated_at: 2026-12-21T04:34:53Z
parent: stimming-iyp7
---

Tom asks for the volume from up top at the base of the upper void.
- [x] Compare the two decks and measure the floor
- [x] Reuse the baked banks and keep the centre open
- [x] Check both renderers, the descent and cost

## Summary of Changes

Reused the ammonia bake at two scales on the brown deck. Wide banks catch the funnel roots. Closer banks part around the descent. The crown light follows the rear-right opening. Filtered the cached depth test across the crown to soften cutoffs. No extra texture or bake.

At −43 km WebGPU without the cabin measured 17.8 ms moving and 9.9 ms with the cache held. WebGL2 in the cabin measured 12.8 and 8.7 ms. Checked the moving and baked views, 1280 px, both phone orientations and a GL descent from −20 to −68 km. No console or GL errors. WGSL generation, build, toy tsc, syntax, four depth tests and diff check passed.

NEXT: Tom judges the lower banks and picks the next visual change.
