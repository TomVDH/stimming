---
# stimming-xexs
title: 'Volcano stage 3: shared time of day and clouds, more village, lava that reaches it'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-24T11:49:34Z
updated_at: 2026-12-25T02:30:52Z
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
