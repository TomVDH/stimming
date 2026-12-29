---
# stimming-xexs
title: 'Volcano stage 3: shared time of day and clouds, more village, lava that reaches it'
status: in-progress
type: feature
priority: normal
tags:
    - toy:volcano
created_at: 2026-12-24T11:49:34Z
updated_at: 2026-12-25T09:05:27Z
---

Tom, 2026-12-24, on the longer column: 'This is looking very impressive.' Then his asks, one visible change at a time, Tom judges each:

- [ ] Clouds: 'import ... the shared cloud FX card'. shared/clouddeck.ts (three.js 0.170, WebGL). 'Make sure that we retain the ones that we have right now as a fallback, because I do like the look of them. But if we like the shared [card] more, we're going to transition to that one.' Keep volcano/clouds.js; a switch picks one.
- [x] Time of day (stimming-r1qh): 'import the shared time of day'. shared/daytime.js. Keep the present blue hour as the fallback.
- [ ] Village: 'A little bit more villages or buildings in front of the volcano, just a bit more variety there.'
- [ ] 'a nice little whirly noise situation that pops up as we're going through it'. Tom: a swirl in the picture.
- [x] Lava (stimming-vq5g): 'repeated eruptions and extreme interaction with the volcano will cause lava streams to come out of it.'
- [ ] Village lost: 'persistent doing of that will cause the lava streams to, of course, roll down the hill and destroy the entire village.' The village stands 8.5 km out; the lava's pace needs Tom's answer against the real-speed rule.

Note: clouds.js also marches the plume (plume.js), so the shared deck needs the plume composited with it.

## Clouds, 2026-12-24
Built: volcano/deck.js, a Dev row Clouds (Own or Shared), the module's rows, FX_PRESETS.volcano. Seen in the pane, console clean. At 1345 x 1365 on the shared GPU, rough: 47 fps shared, 59 fps own.
Limit: the shared deck has no light with a place, so the eruption lifts all of it evenly. A vent light needs an extension in shared/clouddeck.ts, its own bean and Tom's yes.

## More asks, Tom, 2026-12-24
- [x] 'lets start with hooking in the basics from our shared cards if not already': shared glow and grade, Film, smoke light.
- [x] 'we [w]ant expressive billowing billows from the volcano'
- [ ] Later: 'eventually we want the plume to reconstitute into the clouds as well'

## Shared cards, 2026-12-24
Built: shared glow, shared smoke light at the old values, shared Film as a Look setting (Lively is the default, the intro plays in Film). All have Dev rows.
Still the toy's own: the plume fluid, the sky, the grade with the pressure ring, the village and the lava.
Found in `shared/film-gl.ts`, not fixed: `history()` leaves its new texture on unit 0 after the input was bound there. The first frame after a resize can fail to draw (GL_INVALID_OPERATION, feedback loop). The fix binds the input again after `history()`. It needs its own bean and Tom's yes.

## Billows, 2026-12-24
Built in volcano/plume.js: noise carried by the gas, swelling ash, a bisected edge, self-shaded lobes. clouds.js now takes the shared volume noise in place of its own copy.
Seen in stills only: the pane was hidden, so the fluid was stepped ahead by hand. The cloud and column pass took 2 to 25 ms on the busy shared GPU, median 8, at 1020 x 1365. Tom judges the motion.
Known: the flat top where the column meets the deck; the later 'reconstitute into the clouds' step takes it.

## Ash into the clouds, 2026-12-24
Tom on the billows: 'Good, next: into clouds'. Built: volcano/umbrella.js. Seen in stills, the plume stepped ahead by hand; not timed. It works on the toy's own deck only.
Open: plume.js still carries its own copy of the 3D fluid; shared/fluid3d.ts (stimming-y6mo) is the shared one. The billows (lobes that ride the gas) are the toy's own; a shared version needs its own bean and Tom's yes.

Same day: the column moved to `shared/explosion.ts` (stimming-fdso).

## The ash column against the papers, 2026-12-25

Tom's ask: measure first, change nothing. Read back from the gas grid, stepped at 1/60 s. Heights are over the vent. The top is the highest slice with smoke over 0.1.

| What | Ours | Papers |
|---|---|---|
| Climb, full hold | 815 m at 2 s, 1935 m at 10 s, 2145 m at 20 s | 180 to 715 m in 30 s (Sabancaya, small blasts); 22 kt nuclear cloud: 910 m at 10 s, 2010 m at 30 s (`DAWN_REAL` in `shaderbench/nukes/shots.js`, less the tower) |
| Gas in the column | mean 100 to 150 m/s up to 1.5 km | 5 to 15 m/s in the buoyant part; 97 m/s at most at the vent (Sabancaya) |
| First cloud widens | 0.37 m per m (full), 0.21 (half), 0.32 (tap) | 0.10 to 0.22 (Jodoin 2023) |
| Steady column draws in air | 0.10 to 0.16 from 750 to 1250 m; 0.03 to 0.04 in the jet | 0.09 to 0.15 (Costa 2016); 0.15 +- 0.04 (Sabancaya) |
| Full storm wind | top 3 % lower, no bend over the noise | top 56 % lower (Costa 2016) |
| Widest at | 0.87 of the top | 0.68 to 0.75 of the top (Costa 2016) |

A trial in the pane only: the gas clock at a third gives 1165 m at 10 s, 1795 m at 30 s, 2005 m at 45 s. The wind still does not bend it: the jet holds the axis to 950 m and the gas stays too fast.

Source for Sabancaya: a thesis, University of Padua, "High-resolution video characterisation of Vulcanian plumes at Sabancaya volcano, Peru", chapters 5.3, 6.3 and 6.4.
