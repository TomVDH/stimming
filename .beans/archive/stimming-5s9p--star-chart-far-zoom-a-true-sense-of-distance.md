---
# stimming-5s9p
title: 'Star Chart: far zoom, a true sense of distance'
status: completed
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T21:51:40Z
updated_at: 2026-12-14T20:11:22Z
parent: stimming-e35i
---


Tom (2026-12-06): far out we are really far from the star. A wiggle zooms out further, past the Sun's heliopause (an egg). Other objects gain a far stage. At max zoom the object is a dot among the stars, with an accurate look for its kind.

## Plan (draft, Tom picks the first part)
- [x] 1. Deep zoom: past x32 a wiggle at the end unlocks a deep pull-back (log scale, to about x100,000)
- [x] 2. Scale cues: the flare, glow and streak shrink with distance; the eye adapts back down; the star dims on an inverse-square magnitude curve; the far stars thicken and drift with depth
- [x] 3. Sun egg: the heliopause, a faint bubble with its nose to the interstellar wind
- [x] 4. Far stages for other objects (bow shocks, Mira's tail, nebulae, rings, companions)
- [x] 5. End state: a dot among the stars, its look by kind
- [x] Doc lines in docs/toys/starchart.md (Zoom row, line 38, Real light) fixed with each change

## Notes
- Tom (2026-12-06): the far flare takes its size from brightness, not the disk; it can stand larger than the star; near in the disk outgrows it.
- Tom (2026-12-06): farther out the flare dims and shrinks; max zoom is a dot among the stars. The max zoom end will link to the coming deep field toy.

- Far stars: clear only at the deepest zoom, 0.3 at x32 (Tom, 2026-12-06).

- 2026-12-06: zoom smoother and lighter (Tom): x32 no longer holds; a gesture leads one stop; 1.8 s a stop; notches catch within 0.2 and settle gently; push 0.06 leaves a stop; heliopause slow bump 1.2.

- 2026-12-06: off-centre pull-back (Tom picked A, then less): 0.18 of the half frame toward the lower left past the full star, centred again at the deep end.

- 2026-12-06: Zeta Oph far stage (Tom: good): true Wilkin arc at 850,000 R fades in past x32; the near 6 R arc fades out; the deep slows round L 19.

- 2026-12-06: Mira far stage (Tom: good): the true tail, bow 8,100 R, 13 ly, fades in past x32; the deep slows round L 17; at the end it sinks into the glow.

- 2026-12-06: Ring nebula far stage (Tom picked A: one nebula, true scale, go farther): it grows from 24 R to 4.2e8 R a little slower than the view, so it shrinks smoothly to a patch; its deep runs to 27 doublings. Same pattern to follow for the Crab, then Zeta Oph and Mira (they still cross-fade two copies). Next: dim the far glare on the Ring.

- 2026-12-06: the Ring's far glare at 0.3 (Tom: good).

- 2026-12-06: Crab far stage (Tom: good): one nebula from 280 R to 5.2e12 R, deep to 37 doublings (x137 billion), pulsar far glare 0.3.

- 2026-12-06: Zeta Oph (Tom picked A): one arc, 6 R to 850,000 R across the zoom; sweeps in about x2,800; deep slows round L 12.

- 2026-12-06: Mira (A): one tail, bow 2.6 R to 8,100 R across the zoom; spans the frame about x3,700; deep slows round L 12. No object swaps two copies now.

- 2026-12-06: Fomalhaut (Tom: good): the belt grows from 6 R to 16,000 R (140 AU) across the zoom; lost in the glare from about x30; clumps scale with the belt.

- 2026-12-06: Polaris (Tom: good): Ab (18 AU, 84 R) and B (2,400 AU) as true-scale points, compStar. Every far stage in the list is done; the max-zoom check of the black holes, pulsar and lensed stars remains.

- Sgr A* max zoom: the nuclear star cluster at true scale in the final pass (crowd, uCrowd); Tom approved, 2026-12-06.

- Pōwehi max zoom: M87 at true scale, glow, kpc jet and globular clusters (m87, uGal; cellStar shared with the Sgr A* crowd); Tom approved, 2026-12-06.

- Earendel and Mothra: the lens scene stays through the zoom (grows 2^16), far glare 0.1, far flare 0.25 (uFarK); Tom approved, 2026-12-06. UHZ1, MoM-z14 and the Einstein Cross not yet checked.

- 2026-12-06: Earendel and Mothra: the off-centre drift runs right only (no left-right jiggle). The deep field keeps most of its screen size (uDeepK) and is the far sky: the sky stars fade out under the lens scene. Tom: good, commit it.

- 2026-12-06: UHZ1 takes Earendel's far settings: the scene stays (TRUE_SIZE), glare 0.1, far light 0.25. Tom: good, commit it. MoM-z14 and the Einstein Cross next.

- 2026-12-06: MoM-z14 takes the same far settings as UHZ1. Tom: good, commit it. The Einstein Cross is next.

- 2026-12-06: The Einstein Cross takes the same far settings. Tom: good, commit it. All five lens scenes now hold at max zoom.

## Summary of Changes

- The zoom runs past x32 into the deep, to about a million times back; the rail grows a dotted deep stretch.
- The far flare takes its size from brightness and shrinks to a dot; the eye adapts late; the far stars clear only at the deepest zoom.
- The Sun egg: the heliopause crossing.
- Far stages at true scale: Zeta Oph, Mira, the Ring, the Crab, Fomalhaut, Polaris, the Sgr A* cluster, M87 round Powehi.
- All five lens scenes (Earendel, Mothra, UHZ1, MoM-z14, the Einstein Cross) stay through the zoom with a small far glare; their deep field is the far sky.
- The pulsar wind is baked for frame rate.
