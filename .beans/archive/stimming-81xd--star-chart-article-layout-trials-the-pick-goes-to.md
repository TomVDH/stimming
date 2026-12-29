---
# stimming-81xd
title: 'Star Chart: article layout trials, the pick goes to shared/catalog'
status: scrapped
type: task
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-06T23:38:17Z
updated_at: 2026-12-14T20:11:42Z
---


Tom, 2026-12-06: 'lets get the layouts sorted -- bc they will become shared for deep field and planeterarium as well'.
Three article layouts as trials in Star Chart (richest content: facts, fun facts, names, photos, eggs), behind ?art= so the default stays as it is.
The pick then moves into shared/catalog/article (hard rule 3: own bean and Tom's yes), and Star Chart adopts the kit.

- [x] A: column (today's layout), the baseline
- [x] B: spread: the facts in a fixed rail, the text in its own column beside it
- [x] C: chapters: one part at a time, paged with arrows and keys
- [x] D: plate: the facts as notes on hairline leaders from the full star's limb; the other names ring the disc (wide stage, full view)
- [x] E: log: 'Received from <name>: this light left it in <year>', then RX-stamped paragraphs that decode from noise as they arrive
- [ ] Tom judges live on Vega; picks one
- [ ] Port the pick to shared/catalog (separate bean, Tom's yes)

## Skill mocks (Tom: the five look like AI slop)
Four static mocks in starchart/_mock/ (never commit; delete after the pick), one skill each:
1. Gutter (build-awwwards-quality-sites): the name split round the disc; blocks swing left and right down the flanks.
2. Set to the limb (impeccable): one column whose lines bend round the disc's edge.
3. Balmer plate (frontend-design): the facts hang on Vega's hydrogen lines on a wavelength scale.
4. Read across (design-taste-frontend): difference-blended text read straight across the disc.

## Under the stage (Tom, 2026-12-06)

Tom rejected all nine stage layouts and picked: under the stage.
- [x] Trial layouts reverted from article.js and article.css (patch kept in the scratchpad)
- [x] The second I builds the article in the annex, after the title, and walks down with the bar's Musings key
- [x] The card stays on the stage; I or Escape in the annex walks back to the toy
- [x] Layout: name, type and Latin name over a reading column; the facts in a sticky rail at the right; one column under 820 px
- [x] Dither draws at the frame's real width
- [ ] Tom judges it live
- [ ] Update docs/toys/starchart.md, remove the dead stage-overlay CSS, delete starchart/_mock/

## Reasons for Scrapping

Tom, 2026-12-06: "artciels are IN toy -- not on the annex", then "lets move away".
All nine stage layouts and the annex trial are rejected. The article stays the committed on-stage overlay (d34fd822). No layout goes to shared/catalog from this bean. The trial code and the mocks are removed.
