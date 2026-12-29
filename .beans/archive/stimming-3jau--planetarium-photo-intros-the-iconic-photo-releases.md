---
# stimming-3jau
title: 'Planetarium: photo intros, the iconic photo releases into the toy'
status: completed
type: task
priority: normal
tags:
    - toy:planetarium
created_at: 2026-12-07T06:38:30Z
updated_at: 2026-12-14T20:12:48Z
parent: stimming-aenj
---


Tom, 2026-12-06: "the intro anim for every planet is one iconically famous photo of the object -- with the filter applied of the probe that did it -- and then a slow release of the filter mask on the image to the toy itself -- for the photo we want that blue marble one".

Rebuild First light (planetarium/src/view/firstlight.ts). Earth first: the Blue Marble, Apollo 17, AS17-148-22727, 7 December 1972.

- [x] Tom confirms the reading of the intro
- [-] Tom picks how the large intro photos load (stream or budget): moved to the follow-up bean
- [x] Earth: Blue Marble intro, judged live by Tom
- [x] Apollo Hasselblad and Ektachrome look in shared/probecam (own shared bean, Tom's yes)
- [x] Jupiter: the photo intro, judged live by Tom
- [x] Moon: Luna 3 far side, posed, judged live by Tom
- [x] Venus: Mariner 10 UV, posed, judged live by Tom
- [-] Io: its intro, judged live by Tom: moved to the follow-up bean
- [-] Then one world at a time: moved to the follow-up bean

Tom, 2026-12-06: "spin up a separate session for the intro anis per planet -- we will need to redo these -- we will start with jupiter". Jupiter goes first, before Earth.

Jupiter: posed First light on the live globe, Voyager 1 PIA01509 (Tom, 2026-12-07: 'Looks right, commit'). Earth: posed on the Blue Marble, no camera look yet (Tom, 2026-12-07: 'Looks right, commit'). Next world: Tom picks.

Tom, 2026-12-07: black-and-white, grainy probe frames count as intro photos too (relayed by the article-photos session).

Parked, 2026-12-07 (wrap-up order): Io's intro, Galileo true colour, 3 July 1999, built and not yet judged by Tom. Pose { yaw: -6, pitch: 12, roll: 0, lon: 0, lens: 1.6 }, glide 10 s; the 12 degree raise keeps Jupiter out of frame. Patch: side-session-notes/local_67ea6624-3ec4-4d19-af75-fd360acb598b/io-intro-pose.patch. Open point: Pele's plume shows as a white fan; the photo shows only its red ring. After commit, tell the cuts session (Io then needs cuts).


## Jupiter intro squigglies (fixed, 2026-12-07)

Crawling yellow contours over the bands during Jupiter's First light. Cause: Jupiter's thin air shell z-fought the clouds. The 0.2 degree lens puts the eye hundreds of radii out, and the near plane at d / 50 left too little depth to part the shell from the globe; Voyager's gain made it show. Hiding the shell cleared it (Tom: "Its gone!"). Fix: a far eye keeps its near plane 100 radii short of the world (`NEAR_GAP`, `planetarium/src/view/view.ts`). Tom, 2026-12-07: "we fixed it! well done, close the bean". Ruled out first: ghost, warp, register, pausing the flow.

First light now reads `probeOf`, so it shows each camera with its stored Dev edits (Tom: intro looks match the Dev presets).

Open items moved to the follow-up bean (First light polish): photo loading, Io's intro, the next worlds.
