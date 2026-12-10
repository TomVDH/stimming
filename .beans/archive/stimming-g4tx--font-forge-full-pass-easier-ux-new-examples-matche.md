---
# stimming-g4tx
title: 'Font Forge: full pass, easier UX, new examples, matched pairs'
status: completed
type: task
created_at: 2026-12-07T05:03:21Z
updated_at: 2026-12-07T05:03:21Z
---

Tom (2026-12-06): "this type lab sucks -- do a full pass on ur current font forge -- redo ux so its easier to use -- also can we pls update all examples in there -- can we pls get better font matching and combos presented".

Lab only: accesslab/type.html, accesslab/type-specimen.html (new), accesslab/type-sandbox.html. No shared/ change. Trial fonts load from Google Fonts in the lab only; production stays B612 and Iosevka Term Slab.

- [x] Layout: a side panel for fonts, the stage takes the rest
- [x] Two voices, not four roles: Writing (--sans) and Machine (--slab)
- [x] Pairs: curated pairs, each shown in its own fonts
- [x] Matching: measured x-height match between the two voices; lists sort by match
- [x] Every font shown in its own face in the lists
- [x] Stage: a new specimen page with every text part (wordmark, intro, bar, sheet, card, article, annex), dark or bright star
- [x] Star Chart and Pop field sandboxes stay as stages
- [x] Options: numbers, case, edges, copy CSS, reset
- [x] Check in the pane; commit and push

## Summary of Changes

- `accesslab/type.html` rebuilt: a side panel (Pairs, Writing, Machine, Options) and a full-height stage.
- Two voices replace four roles: Writing sets `--sans`, Machine sets `--slab`.
- 18 curated pairs in four groups (House, One family, House machine, House writing, Mixed); 29 fonts, each shown in its own face.
- Match: each font's x-height and stroke darkness are measured in the browser; lists sort by match to the other voice. House (B612 + Iosevka Term Slab) scores 72.
- `accesslab/type-specimen.html` (new): wordmark, intro, card and article on `shared/type.css`, bar, settings sheet, annex; real copy from toys.json, the menu and the annex; dark, star or still backdrop.
- DESIGN.md Font Role Rule and accesslab/AGENTS.md updated.
