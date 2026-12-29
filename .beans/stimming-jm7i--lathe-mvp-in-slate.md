---
# stimming-jm7i
title: 'Lathe: MVP in Slate'
status: in-progress
type: feature
priority: normal
tags:
    - toy:lathe
created_at: 2026-12-06T19:48:12Z
updated_at: 2026-12-14T20:10:18Z
parent: stimming-p0bu
---


Free turning at a wood lathe: the pointer is the chisel; shavings fly; the wood bites back. Stack type: Scene (three.js 0.170, TypeScript in lathe/src). Idea 290 in docs/toy-ideas.md. Plan: docs/plans/lathe.md. Slate. Tom judges each step live.

- [x] Tom approves the plan
- [x] 1 Scaffold and the cut
- [x] 2 Wood grain (built; Tom judges)
- [x] 3 The bite (spin sags under load, chatter, catch; Tom: "Good, bite done")
- [x] 4 Shavings (curls and chips; Tom judges)
- [x] 5 Woods: fifteen on a tray, one per pass (all fifteen built; Tom: "Good, woods done")
- [x] 5b Tools: five on a tray, one per pass (all five built)
- [x] 6 The lathe (rig fidelity pass; Tom judges)
- [ ] 7 The workshop (lamp, shadows, room done; Tom cut the ambient dust as cheap; dust comes from the cut in step 4)
- [ ] 8 Hardening (checks done, context restore fixed, slow-frame step added; Tom judges live)
- [ ] 9 Toy doc complete; Slate tile done (stimming-9lup, icon A, Tom: "A is good")

## Tom's passes, 2026-12-06

- Views: Close (angled in on the wood), Iso and Wide, a View choice in the bar.
- PBR and fidelity, one pass each: wood, chisel (seated on the rest), rig.

- Motor switch (Space), run-up 3.5 s, run-down 5 s, feed 0.12, drag under load (Tom: wood shaved too fast, no motor control).

- Spin blur follows motor speed, 3 to 12 jittered taps (Tom: wants rotational blur).

- Dust from the cut: grains and haze carried by the air, glowing in the lamp beam (Tom: wants dust flying off and under the lamp).

- Light: cool-over-warm fill 0.6, warm ceiling wash on wall and bench, fog, lighter wall, hung tools mirror less (Tom: wall black, tools weirdly lit).

- Dust floats longer (18-32 s), no early despawn, slower, broader air (Tom: aggressive despawning, too much like a fluid particle system).

- Machine PBR: drawn paint maps (edge chips to bare iron, orange peel, grime) and ground steel streaks (Tom: pbr the machine, same as the bread machine).

- Bench PBR: drawn oak colour, roughness and normal maps on a rounded slab (Tom: pbr the table).

- 2026-12-06: cursor pass. A white ring on the wood, an amber dot while cutting; the bar keeps its arrow (Tom: "confusing when we take control of the tool").

- 2026-12-06: tool shading. Satin steel with polish lines, dull brass, ash with raised grain; wall tools keep their steel bright.

- 2026-12-06: Tool tray (T) and the roughing gouge: a wide shallow nose, faster feed, mostly chips. The cut takes a cup: 1 round, 0 flat. Tom: "Tools good, do tool list".

- 2026-12-06: the skew chisel: a flat bar, double bevel, edge slanted 30 degrees; a flat nose planes even steps and throws long curls. Tom: "Good, do skew".

- 2026-12-06: the parting tool: a thin blade on edge, ground from below; a 0.024 wide flat nose plunges fast and throws chips. Tom: "Good, do parting".

- 2026-12-06: the scraper: a heavy flat bar with a round nose, steep bevel from below; a wide gentle nose, slow feed, three times the dust. Tom: "Good, do scraper".

- 2026-12-06: burl. uBurl swirls the rings by three noise octaves, dark clouds, eyes (dark knot, pale ring, rings crowd in) and pin knots in clusters. Tom: "Next wood: burl".

- 2026-12-06: spalted maple. uSpalt: a grey stain in patches, black zone lines from noise contours at three scales. Tom: "Good, next wood".

- 2026-12-06: olive (uStreakFreq: wavy contour lines in bunches). First load had grown past 20 s: the union shader, repeated by 12 blur taps. Fix: per-wood defines; a first pick now compiles in about 1 s. Tom: "Good, next wood".

- 2026-12-06: ebony: near black, faint brown streaks, gloss 0.6 (cut roughness and sheen down). Tom: "Good, next wood".

- 2026-12-06: bog oak: grey black, open pores, pale long rays (fleckSize 2.4). Tom: "Good, next wood".

- 2026-12-06: petrified wood: W_STONE, four mineral bands from the rings, mottle, quartz glints, gloss 0.85. Tom: "Good, next wood".
- 2026-12-06: ember wood: W_EMBER, char checks in uneven blocks around the spindle, some cracks glow (uGlow emission), cold cracks black. Tom: "Good, next wood".
- 2026-12-06: amber heart: W_AMBER, pine outside, an amber core round the spindle (radius 0.27) with resin clouds, flow lines, specks, a soaked rim band, faint glow. Tom: "Good, next wood".
- 2026-12-06: weeping heartwood: W_WEEP, pale sapwood, a wine red heart (radius 0.33), damp, sap drops as domes, tears along the grain. Tom: "Good, next wood".
- 2026-12-06: watching burl: W_WATCH inside W_BURL, eyes on a 10-row grid round the spindle at any depth, pupils turn to the camera. 3D eyeballs in cells rarely met the surface, so the eyes sit on the surface. Tom: "Good, next wood".
- 2026-12-06: star wood: W_STAR, small stars from 3D cell points, bright stars with halos (uGlow), wispy nebula as its own emission (streak and fleck colours). A white nebula glow lifted the base to grey; removed. Tom: "Good, next wood".
- 2026-12-06: ringless wood: W_RINGLESS, one bone tone #c4bdb0 with slow drift, flat relief, roughness 0.4, gloss 0.35. Tom: "Good, next wood".
- 2026-12-06: elder heartwood: W_ELDER, 180 fine rings faded below a pixel (260 aliased to moire), darker with depth, warped gold silk that moves with the camera. Tom: "Good, woods done".
- 2026-12-06: bite part 1: the cut loads the motor. Wood removed a second, eased over about 0.17 s, sets a sag up to 0.7 of the speed; the spin falls in 0.5 s and recovers on the run-up rate. Measured: 3.0 to about 2.2 turns a second on a moderate cut, back in about a second. Tom: "Good, do chatter".
- 2026-12-06: bite part 2: chatter. Load from 0.02 to 0.08 a second eases in a random shake each frame: chisel up to 0.006, view up to 0.004 scene units, times spin share. Reduced motion: none. Dev row Chatter. Tom: "Good, do the catch".
- 2026-12-06: bite part 3: the catch. Chance from load 0.06 to 0.15 a second, cool 1.5 s. profile.tear() digs up to 0.025 ragged and marks tear per station; aTear attribute; torn patches in the shader. kick() holds the tool off 0.35 s; spin x0.55; jolt eases over 0.1 s. Two node tests. Checked with a forced catch through a temporary hook, then removed. Tom: "Good, bite done".
