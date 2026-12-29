---
# stimming-3u3n
title: 'Star Chart: ten more Villeneuve menu icon candidates'
status: in-progress
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T20:17:23Z
updated_at: 2026-12-14T20:09:47Z
parent: stimming-e35i
---


Tom (2026-12-06): "make ten more icons in the villeneuvian style for star chart -- one by one -- to preserve quality".

Round 2 of Villeneuve-mood candidates. One module each in icons/spike/starchart-2/, gallery icons/spike-starchart-2.html (Current first). Build one, check it live, show Tom, apply his notes, then the next. The live icon stays until Tom picks one.

- [x] Gallery icons/spike-starchart-2.html with Current
- [x] Icon 1: Comet, cut (Tom: not a chart object; XX Trianguli takes its place)
- [x] Icon 2: Ringed, cut (Tom: inaccuracies; no planets, only the chart's own objects)
- [x] Icon 2b: Epsilon Aurigae (pushed for Tom to judge on the sheet)
- [x] Icon 3: Zeta Ophiuchi (pushed for Tom to judge on the sheet)
- [x] Icon 4: Crab Nebula (pushed for Tom to judge on the sheet)
- [x] Icon 5: Beta Lyrae (pushed for Tom to judge on the sheet)
- [x] Icon 6: Eta Carinae (pushed for Tom to judge on the sheet)
- [x] Icon 7: VFTS 352 (pushed for Tom to judge on the sheet)
- [x] Icon 8: Earendel (pushed for Tom to judge on the sheet)
- [x] Icon 9: V838 Monocerotis (pushed for Tom to judge on the sheet)
- [x] Icon 10: WR 124 (pushed for Tom to judge on the sheet)
- [x] Icon 11: XX Trianguli, in place of Comet (built to the Horizon, Limb and Transit bar)
- [x] Each icon reacts to enter, move, leave; idle does no frame work; reduced motion is still
- [x] Motion pass on every icon: richer pointer play, a slow loop while the pointer stays (Tom: "want a interactivity or passive animation pass on all of them")
- [x] Detail pass on every round 2 icon to the Horizon, Limb and Transit bar (Tom: "the fidelity of horizon limb and transit have not been matched since")
- [ ] All ten judged by Tom, committed and pushed

## Notes

- Tom (2026-12-06): "it has inaccuracies -- also are we doing planets? let's focus on the objects we have in our star chart". Ringed is cut. From icon 2 on, every icon is a Star Chart object.
- Tom (2026-12-06, via the parent session): "continue on with 10 more, one by one, icons in the style that we've done". Build, check live and push each; Tom judges on the sheet.
- No feGaussianBlur on anything that moves on hover: a changing blur flickers. Gradients give the softness. Tile art ignores the pointer (`.tile svg { pointer-events: none; }`).

- Tom (2026-12-06): the object icons are also for the star tray tiles and the article card headers ("tray tiles -- but also article card header representations -- keep going as you were"). Each must read at tray size (the tray's `.sl-pic` box, square). Wiring them into `starchart/` is a separate bean: other sessions own that folder.
