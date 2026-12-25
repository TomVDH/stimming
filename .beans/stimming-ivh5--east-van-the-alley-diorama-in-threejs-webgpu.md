---
# stimming-ivh5
title: 'East Van: the alley diorama in three.js WebGPU'
status: todo
type: task
priority: normal
tags:
    - toy:eastvan
created_at: 2026-12-25T08:48:45Z
updated_at: 2026-12-25T18:52:12Z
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
