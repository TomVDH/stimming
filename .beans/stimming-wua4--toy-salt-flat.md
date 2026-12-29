---
# stimming-wua4
title: 'Toy: Salt flat'
status: in-progress
type: feature
priority: normal
tags:
    - toy:saltflat
created_at: 2026-12-13T10:24:57Z
updated_at: 2026-12-13T11:41:01Z
---

Idea 215, size S to M. A thin sheet of water mirrors the sky; drag to ripple it.

Source: docs/toy-ideas.md. Size is a guess. Picked by Tom, 2026-12-13.
New toy: it starts in the Lab. Guide: docs/guides/new-toy.md.

- [x] Ask Tom the opening questions
- [x] Open reference photos
- [ ] Build an MVP and show it early
- [ ] Tom reviews

## Plan (draft, 2026-12-13, awaits Tom)

Status: not built. Id `saltflat`. Lab toy.

**Look.** A level horizon at mid stage. Real sky above, the same sky mirrored below. A thin mountain strip and its double. Near the eye, salt polygon ridges show faintly through the water.

**Reference** (Wikimedia Commons, search "salar de uyuni reflection water"; night search not yet viewed):
- Calm water gives an almost exact mirror; the horizon nearly vanishes into pale haze.
- Dry salt shows as dark or white bands that cut the reflection.
- Distant mountains are very low and thin. Lone figures or a car give scale.
- Palettes: pale blue noon, pink-blue afterglow, orange dusk with dark ripple stripes.

**Interaction.** Drag draws a wake; tap drops one ring. The mirror breaks, then heals to glass.
**Time idea (proposal).** Left alone, the day turns slowly. At night you stand in the stars.

**Technique.** Raw WebGL2. A ping-pong wave-equation height field gives the slope. One full-screen pass: ray to the water plane, reflect, sample the sky by direction, small Fresnel over a dim salt floor.

**Reuse.** `sky.js` (`skSky`, `skClouds`, `skNight`, `skStarField`), `daytime.js` (`dayAt`, `dayClock`), `water.js` (`wtFresnel`, `wtFoot`; its waves are wind waves, not drag ripples), `gl.js` (targets), `environment.js` as runner if it allows the sim pass. No shared edits. No new library or asset.

**Budget.** Under 100 KB of own files. 30 fps or better; sim grid about 512, smaller on low detail. Loop stops when the water is flat and the clock is still.

**Risks.**
- A plain mirror can look empty or like stock wallpaper: horizon content and the salt floor must carry it.
- Ripples at a grazing view alias into shimmer: fade slope with `wtFoot`.
- A slow day is per-frame work: at idle the loop must still sleep.
- `skClouds` may look flat when doubled; judge early.
- Portrait 375 x 812 needs its own horizon height.

**First step on a yes.** A still mirror plus drag ripple at one hour, screenshot to Tom, then time.

## Tom's answers (2026-12-13)

Tom: "Yes, your picks".
1. View: eye level, low level horizon.
2. Time: drag breaks the mirror, it heals; left alone the day turns slowly into stars. No hour picker.
3. On the flat: thin mountain strip and faint salt ridges only. No figure or object.

## Progress (2026-12-13)

- [x] Still mirror and drag ripple at one hour; Tom: "Yes, add time".
- [x] Turning day: 1 h per 15 s; still water ticks at 4 fps; reduced motion holds the hour.
- [ ] Check 1280, 375 x 812, 812 x 375.
- [ ] Tom rules on the slow tick versus the 60 s sleep rule.

- [x] Night: near-black sky, dense stars, a dusty Milky Way mirrored in the water (Tom: "Fix the night").
