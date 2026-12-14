---
# stimming-iew3
title: 'Sea foam: split Foam into Crest foam and Lull foam'
status: completed
type: feature
created_at: 2026-12-14T04:41:03Z
updated_at: 2026-12-14T04:41:03Z
---

Tom, 2026-12-14: 'the surface is still milky -- the foam slider needs to be split up with sub sliders -- crest foam, lull foam -- its especially foam in the lulls that seems to be stay milky. happens on analytics -- and field as well'.

## Summary of Changes

shared/ocean-surface.ts: uFoamCrest and uFoamLull (default 1, so the look is unchanged). A varying vLift carries the water's height. onCrest is the top of a tall roller (vLift over uHero, 0.3 to 0.75) or a breaking roller cap. Roller caps take Crest foam; trails, fold whitecaps and foam memory, code-red spume, crest heads and the Field's dye take the mix of the two by onCrest.
shared/waterscape.ts: set({ foamCrest, foamLull }). FX lab Ocean card: Crest foam and Lull foam rows under Foam, 0 to 2, default 1.
Sea v14.
