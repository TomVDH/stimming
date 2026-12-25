---
# stimming-5gc0
title: 'FX lab: ten more nuclear blasts, five conventional and five crazy (fxlab/nukes)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T00:42:43Z
updated_at: 2026-12-25T08:25:16Z
---

Tom, 2026-12-24: '10 more blasts -- 5 conventional and 5 crazy -- suggest first', then 'Build all ten'. They join the five of stimming-i4o3 on the same page, fxlab/nukes/. Own files only; one blast at a time, each looked at through the whole shot and pushed.

- [x] Page takes fifteen blasts; a second shot file
- [x] Shallow underwater burst in a lagoon
- [x] Surface burst on a reef
- [x] Airdrop over tundra in winter
- [ ] Night tower shot, high-speed camera
- [ ] Small burst in a forest, from a trench
- [ ] Burst on the Moon
- [ ] Burst inside a thunderstorm
- [ ] Deep-ocean burst, from below
- [ ] Burst in a gas giant's clouds
- [ ] A shot as a paper diorama
- [ ] Frame rate, console, tests, summary

## Rework first (Tom, 2026-12-25)

Tom, 2026-12-24, on the blasts: 'most of these suck kind of'. New blasts wait. The page is now shaderbench/nukes/.

- [x] The smoke no longer fills in and thins out: the two noise sets join as in shared/billows-fx. The cover's swing falls from 4.75 to 0.54 % (dawn), 2.46 to 0.41 % (tundra), 1.47 to 0.53 % (lagoon), 6.79 to 1.74 % (buried).
- [x] Desert dawn (Tom's pick): a thick stem with a dust skirt, a deep dome that swells as it climbs, deeper lobes, and the cloud fills the frame. cloud.js has two new uniforms, uGirth and uSkirt; they change nothing in the other shots.
- [x] Tom's verdict on desert dawn: yes, sea next
- [x] Open sea, the blast: a thick stem, a cap that spreads wide under the lid, deeper lobes, a closer frame
- [x] Open sea, the low clouds: a true volume on the shared cloud deck's shapes (clouddeck.ts), drawn at part size; the old height field is gone
- [ ] Tom, 2026-12-25: 'can we consult scientific papers on the propagation of gases in explosions incl nukes etc ot get this accurate'
