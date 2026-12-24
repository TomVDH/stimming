---
# stimming-xexs
title: 'Volcano stage 3: shared time of day and clouds, more village, lava that reaches it'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-24T11:49:34Z
updated_at: 2026-12-24T18:50:33Z
---

Tom, 2026-12-24, on the longer column: 'This is looking very impressive.' Then his asks, one visible change at a time, Tom judges each:

- [ ] Clouds: 'import ... the shared cloud FX card'. shared/clouddeck.ts (three.js 0.170, WebGL). 'Make sure that we retain the ones that we have right now as a fallback, because I do like the look of them. But if we like the shared [card] more, we're going to transition to that one.' Keep volcano/clouds.js; a switch picks one.
- [ ] Time of day: 'import the shared time of day'. shared/daytime.js. Keep the present blue hour as the fallback.
- [ ] Village: 'A little bit more villages or buildings in front of the volcano, just a bit more variety there.'
- [ ] 'a nice little whirly noise situation that pops up as we're going through it'. Tom: a swirl in the picture.
- [ ] Lava: 'repeated eruptions and extreme interaction with the volcano will cause lava streams to come out of it.'
- [ ] Village lost: 'persistent doing of that will cause the lava streams to, of course, roll down the hill and destroy the entire village.' The village stands 8.5 km out; the lava's pace needs Tom's answer against the real-speed rule.

Note: clouds.js also marches the plume (plume.js), so the shared deck needs the plume composited with it.

## Clouds, 2026-12-24
Built: volcano/deck.js, a Dev row Clouds (Own or Shared), the module's rows, FX_PRESETS.volcano. Seen in the pane, console clean. At 1345 x 1365 on the shared GPU, rough: 47 fps shared, 59 fps own.
Limit: the shared deck has no light with a place, so the eruption lifts all of it evenly. A vent light needs an extension in shared/clouddeck.ts, its own bean and Tom's yes.
