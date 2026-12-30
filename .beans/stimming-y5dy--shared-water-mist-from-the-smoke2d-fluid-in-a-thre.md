---
# stimming-y5dy
title: 'Shared: water mist from the smoke2d fluid, in a three.js host'
status: todo
type: task
priority: normal
tags:
    - lane:claude
    - toy:drone
created_at: 2026-12-18T19:15:29Z
updated_at: 2026-12-18T19:57:00Z
parent: stimming-vk1p
---

Tom, 2026-12-18: "we want our fluid smoke shader to produce some nice water mist as well". First user: Zena Wash (stimming-5j4s, phase 3: the jet look).

`shared/smoke2d.ts` billows smoke in one vertical plane on `shared/fluid2d.ts` (raw WebGL2). Wash needs it as spray mist in the plane of the facade, under the jet.

Needs Tom's yes on the module change before the edit (AGENTS.md rule 3). Worktree and PR.

- [ ] Read `docs/plans/fluid2d.md`, `docs/standards/shared-fx.md`, the smoke2d bench in `fxlab/`
- [ ] A mist look: white, cool, no heat lift or a slight one, fast thinning, drift on the wind, sun scatter (`smoke.js` lobe)
- [ ] Run in a three.js host on its context (as `wetglass-sim.ts` does: share the gl, `renderer.resetState()` after); draw as a texture on a plane by the wall
- [ ] The jet's hit point is a moving mouth; the mouth's rate follows the jet
- [ ] Smoke users unchanged (check each smoke2d user)
- [ ] FX lab card row or preset; Dev rows from `shared/devrows.js`
- [ ] `/code-review` before merge


Tom, 2026-12-18: yes, get on it. Done without a shared change: Wash runs createSmoke2D on three's WebGL2 context, wraps its dye and mark textures as three textures, and draws SMOKE2D_GLSL on a sheet 12 cm before the wall (drone/zd1000/wash/mist.js). One wall metre is 20 smoke units. Splash stays for the drops.


Tom, 2026-12-18: the smoke2d mist is thick, hovers and looks wrong. Removed from Wash. smoke2d is a 2D tower-plume fluid; the wanted look is Spark wheel's ice smoke, a 3D volume fluid (shared/fire.js family, WebGPU only). Open: how a WebGL toy gets that volume.
