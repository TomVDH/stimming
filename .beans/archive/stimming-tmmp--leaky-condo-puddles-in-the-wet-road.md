---
# stimming-tmmp
title: 'Leaky condo: puddles in the wet road'
status: completed
type: task
priority: normal
tags:
    - toy:tarpwrap
created_at: 2026-12-06T22:57:36Z
updated_at: 2026-12-14T20:12:49Z
parent: stimming-w7to
---


Tom, 2026-12-06: street dressing "Too empty"; "Yes, puddles"; approach "A: in the road"; design "Approve it".

About a dozen puddles in the road's own material, where the camera sees the street (z 3.4 to 11): the block-side gutter, worn dips, mid-road. In a puddle the road is darker, almost mirror-smooth and more see-through, so the tarp's reflection shows sharp; soft uneven rims. Rain rings while rain falls (none under snow or Rain None; still under reduced motion). One shader patch, no texture; a Dev row Puddles 0 to 1.5. No new idle work.

## Checklist

- [x] Tom approves the design (2026-12-06: "Approve it")
- [x] Road material patch: mask, glassy surface, rain rings; Dev row; a dark floor under the road shows through the puddles
- [x] Check in the pane: console clean; rain, snow, None (snow and None give no rings)
- [x] Tom judges live (2026-12-06: "Looks good")
- [x] Docs; commit and push

## Summary of Changes

- `tarpwrap/main.js`: 14 puddles (`PUDDLES`) in the road. A patch on the road material makes each one darker, mirror-smooth and more see-through. Noise rims with a damp band.
- A dark floor under the road shows only through the puddles, in the haze colour, brighter at a low glance.
- Rain rings from 0.45 m cells; the kind, Rain and Amount set the share. None under snow, hail or Rain None.
- Dev row Puddles, 0 to 1.5 (Block lights).
- `docs/toys/tarpwrap.md`: a Puddles line under How it works; the Dev row in Controls.
