---
# stimming-emmr
title: 'Havoc: port the village as a Slate toy'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-24T20:27:27Z
updated_at: 2026-12-24T21:00:00Z
---

Tom, 2026-12-24: "Let's allow ourselves the three seas still -- well choose later -- this will have to be ported in as a new slate toy called "Emmerich Simulator"".
Source: the private Havoc repo, branch `claude/project-thread-uywa76`, commit e62d882. Stack type: Compute (WebGPU and TSL, with a WebGL 2 fallback).

- [x] The village in `havoc/`, on the live shell, with all three seas
- [x] Off the public site: only main-shelf toys reach it
- [x] The same seed gives the same village and the same hit as in the old Havoc repo
- [x] Strict TypeScript: `npm run check` gives 0 errors for `havoc/`
- [x] All three seas on WebGPU, from this folder
- [ ] Tom picks the sea; the others go
- [ ] Tom settles hosting, the Dutch name, the tier and an icon

## Notes

- Left behind in the old repo: the benches, the labs, Buoy Business, and every model and recording. The toy loads no outside asset.
- New Lite plays baked waves (768 MB). They stay out of git, in `havoc/bakes/`. Without them New Lite runs as New and says so.
- `havocSince` and `beginHavoc` keep their names: they describe the game, not the old project.
- `stimming-7y05` was a second, untyped port of the same source that reached `main` first (941990abf). This one replaces it.
- Tom, 2026-12-24: "i mean emmerich -- rename back to havoc". The toy, its folder and its keys are `havoc` again.
- Bugs fixed, 2026-12-24: gardens and roads now burn, soak and follow craters; fences, trees and props stand on a crater's rim; the tsunami's front breaks white (Classic); the rod's crater is wider and less deep, so its rim no longer draws as teeth.
- Speed, 2026-12-24: far crop blades, water under dry land and unseen noise no longer draw. On an M3 Pro at 2420 by 1354, the overview takes 31% less time in Classic and 22% less in New.
- Bugs fixed, 2026-12-24: a grab stops a camera flight; a resize never blanks the picture; the aim ring sits on the sea and ends at the slab edge; a water grid change or a new village holds the loop while it builds; the purity test runs from a folder with a space.
- Noticed, not changed: at night the New sea's cut face glows brighter than its surface; Classic shows thin beige dashes and pale blobs along the top of the cut face; with 60 fps as the goal, blur, AO and MSAA are the next costs.
- Speed, 2026-12-24: Tom picked half-size contact shadows only. High draws them at half size; Ultra keeps full size. The blur and FXAA trials stay on `claude/project-thread-z12qoa` (1f8ca4f3c), not merged.
- Merged main, 2026-12-30: Zen and Firefox take WebGL 2 by the shared rule (stimming-zc7w); the public site takes only main-shelf toys.
