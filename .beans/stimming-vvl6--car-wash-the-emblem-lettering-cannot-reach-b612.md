---
# stimming-vvl6
title: 'Car wash: the emblem lettering cannot reach B612'
status: todo
type: bug
created_at: 2026-12-24T10:26:30Z
updated_at: 2026-12-24T10:26:30Z
---

Tom, 2026-12-24: "bean these", on the four likely faults of the font scan (<https://claude.ai/artifact/KJ6cnB3nx5sHi1ckev1oXw>). Checked on the live site, 2026-12-24: smaller than first thought.

`shared/emblems/carwash.svg` sets WASH as live text in B612 900. The annex loads the emblem as a CSS image, and an SVG image cannot see the page's fonts, so the word shows in a generic sans.

In the annex the live icon replaces the still emblem, and its WASH is in B612. The fault shows only in the still file: before the live icon mounts, or if it fails to load.

The same text is in `shared/emblems/flat/`, `shared/emblems/glow/`, `shared/tiles/`, `shared/menu/icons/static/` and the source `shared/menu/icons/carwash.js`. `shared/menu/icons/static/flap.svg` also has live text, with no font named.

- [ ] Tom says yes to the change in `shared/` (hard rule 3)
- [x] See the emblem in the annex first
- [ ] Turn the word into paths in every copy, B612 700 (there is no 900)
- [ ] Check whether Flap's static icon has the same fault
- [ ] Tom looks at the emblem
