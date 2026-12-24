---
# stimming-l3a7
title: 'Lens flares: rebuild the weak style groups on SpaceEngine-like rules'
status: completed
type: task
priority: normal
created_at: 2026-12-23T10:57:55Z
updated_at: 2026-12-23T21:12:58Z
parent: stimming-icuc
---

Tom, 2026-12-23: the optical filters, cinema anamorphic (except maybe Silver screen) and photographic glass styles "seem low effort andn ot well made"; expressive effects "also unsure"; look at how SpaceEngine and Astroniki did it.

Tom, 2026-12-23: "Start with the star". The star only; each later step waits for his yes.

- [x] Star size follows the light: a dim light draws a short star
- [x] Uneven rays, with fine fibres between them
- [x] Tom looks at the star
- [x] Make the gallery pictures again (`fxlab/flareproof.js`)
- [x] More ghosts per light, uneven in size, colour and place
- [x] Tom looks at the ghosts
- [x] Make the gallery pictures again after the last flare step
- [x] Anamorphic streak with a broken, tapered core
- [x] Tom looks at the streak
- [x] Fewer styles: 14 of 24, each with its own glass (Tom, 2026-12-23: "Keep Clean prime, Silk")
- [x] Tom looks at the 14 styles (2026-12-23: "Keep Silver screen")
- [x] Make the same cuts in `shared/lens-styles.ts` on `feature/stimming-k9ua` before it merges

## Summary of Changes

- A named light draws a star that follows its strength, up to 16 uneven ghosts, and a cinema streak that narrows, breaks up and ends.
- The Lens card has 14 styles in three groups: Glass, Rays and Cinema. Each one loads its own glass.
- `feature/stimming-k9ua` holds the same 14 styles in `shared/lens-styles.ts`.
