---
# stimming-qquc
title: 'Shared: caustics for three.js toys'
status: draft
type: task
tags:
    - toy:pool
created_at: 2026-12-24T05:36:46Z
updated_at: 2026-12-24T05:36:46Z
parent: stimming-nrme
blocked_by:
    - stimming-pqkv
---

`shared/caustics.ts` runs on raw WebGL2 and `gl.js`. A three.js toy cannot use it yet.

Who could use it, from the code:
- `aquarium/scene.js`: `causticAt(p, t)`, a drawn web pattern
- `beer/src/scene/beer.ts`: a shimmer in the beer
- `ice/src/main.ts`: patches under loose cubes. A cube is no water surface, so this module does not fit it.
- `snow/src/main.ts`: a flat glow, with no water. This module does not fit it.

- [ ] Tom picks the first toy (Aquarium fits best)
- [ ] The ray pass and the map as three.js objects, from the same GLSL
- [ ] The card shows it, or a check proves that both give one picture
