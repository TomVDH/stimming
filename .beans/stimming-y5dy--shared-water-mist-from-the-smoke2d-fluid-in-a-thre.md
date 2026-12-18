---
# stimming-y5dy
title: 'Shared: water mist from the smoke2d fluid, in a three.js host'
status: todo
type: task
tags:
    - lane:claude
created_at: 2026-12-18T19:15:29Z
updated_at: 2026-12-18T19:15:29Z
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
