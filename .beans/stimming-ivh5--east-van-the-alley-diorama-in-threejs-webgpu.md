---
# stimming-ivh5
title: 'East Van: the alley diorama in three.js WebGPU'
status: in-progress
type: task
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-25T08:48:45Z
updated_at: 2026-12-25T19:22:06Z
parent: stimming-fyt4
---

Tom, 2026-12-25: "I wanna build a diorama scene with three js of this alley", then "Mark a bean for the three js -- let's try with blender first here for the heck of it".

The eye stands in the alley between Venables and Adanac, 190 m east of the Drive (index D3-04 to C3-04). The blockout is `eastvan/spike-view.html?spot=drive`. The plan is `docs/plans/eastvan-view.md`: shared modules only, WebGPU first.

- [ ] Tom judges the Blender trial; what works there sets the target here
- [ ] Low houses in place of the big block on the right
- [ ] The inlet opens behind them; the mountains swing left (Tom decides)
- [ ] Light and the Hour control, then the plan's steps 5 to 10

## From the Blender trial (measured 2026-12-25)

- Tom asks if the scene can run with stimming's weather and shaders. Yes, when three.js draws it; Blender's own light and materials do not come over.
- Port the recipe, not the model: houses, garages, fences and poles are rules in `eastvan/blender/build.py`, so code makes them in the page. As plain GLB, alley and houses are 20.8 MB, over the size budget.
- Triangles: alley 117k, houses 161k, city 25k, land 166k. Plants draw 9.9 million and need far fewer trees, lighter far trees and less grass.
- Shared modules on WebGPU today: sky, clouds, rain and snow, fog, screen light, Film. Wet ground is WebGL2 only; a WebGPU twin needs its own bean and Tom's yes.
- The picture to match: `eastvan/blender/out/evening-composed.png` (local).

- After the cut (eastvan/blender/cut.py): 352k triangles drawn, 195k of them unique, 314k vertices, 13,641 plants placed as copies. The cut model may now be small enough to load as a file. Its compressed size is not measured.


## First WebGPU page, 2026-12-25

Tom: "Start three.js". eastvan/spike-alley.html draws the cut scene on WebGPU, and on WebGL2 with ?gl.
- The model loads as one file of 1.42 MB, so the recipe is not ported; only the paints are, in TSL (alley-paints.js). Their numbers come from build.py.
- Shared modules in use: the physical sky (atmosphere-tsl.ts), Colour grade (grade-tsl.ts), backend.ts. Daytime, Weather, clouds and rain are not joined yet.
- 365k triangles and 50 draw calls in a still frame. Shadows draw only after a move.
- Rough time on this Mac, with other work running (load 30 to 50) and a hidden pane: about 16 to 21 ms at 2560 by 1600, 5 to 7 ms at 1280 by 800. The pixels cost the time, not the triangles.
- Correction: 352k was a wrong count. Eight middle trees were left whole and not counted, so the cut was really 401k. They are cut now: 364k.
- Not there yet: soft shade in corners and under eaves, houses and poles mirrored in the puddles, the hour control, clouds and rain, glow round the sun.


- 2026-12-25, Tom: "Move the paints". The paints are the shared Surfaces now (stimming-tcaj), and their five knobs stand in this page's Dev column. Old against new, the same frame at 1280 by 800: 0.035% of the pixels changed, 0.009% by more than 2 of 255. Only the land's own mix of turf, town, forest, snow and sea stays in eastvan/alley-paints.js. This branch took in main and feature/stimming-tcaj.
