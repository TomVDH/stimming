---
# stimming-j0it
title: 'Dépanneur: the scooped snow heaps and flies like snow'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-19T22:14:05Z
updated_at: 2026-12-28T23:19:12Z
parent: stimming-sayr
---

Tom, 2026-12-19: "also the scoop heaping when we scoop through isnt realistic or nice or interactive"

Now: the snow piles on the grid ahead of the blade, with no limit, as a tall cone that hides the shovel. Letting go does nothing.

## Checklist

- [x] Look at real shovelling
- [x] The blade carries a load with a limit: a low, lumpy heap that rolls as it goes
- [x] A full blade spills to both sides in lumps
- [x] Letting go throws the load: a quick hand throws far, a still hand tips it off
- [x] Lumps land, hop and build the pile where they fall; no snow is lost
- [x] Tests first; docs; live check on WebGPU and WebGL2
- [x] No high mounds beside a fast sweep (Tom: "on eitehr side of the shiovel there are high mounds that pile up as we sweep rapidly"): 0.20 m over the old snow, was 0.35
- [x] Less delay (Tom: "there's a bit of a delayy to the scoop and swing exit anim"): the blade is 54 ms behind a 6 m/s hand, was 196; the hand is free after 67 ms, was 717
- [x] A throw clears a deep bank: the load started under the snow ahead
- [x] The trail melds with the snow (Tom: "i can see a trail spawn and despawn"): lumps give their snow over 0.3 s and sink; the rough texture grows with depth
- [x] One scoop takes a layer, not all the snow (Tom: "we ant quite scrape right down to the ashpalt from one scoop -- this is thick montreal snow !")
- [x] The rough trail settles into the snow and smooths over time (Tom: "roughness from scooping around settles into the snow layer and smoothens over over time")
- [x] Reduced motion seen live: the frame settles, then nothing draws
- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Tom's verdict

## Summary of Changes

Built and live. Closed when Tom signed the toy off on 2026-12-28.
