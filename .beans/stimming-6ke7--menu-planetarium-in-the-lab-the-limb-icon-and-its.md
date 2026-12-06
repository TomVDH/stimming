---
# stimming-6ke7
title: 'Menu: Planetarium in the Lab, the Limb icon and its tile'
status: in-progress
type: task
created_at: 2026-12-06T23:30:36Z
updated_at: 2026-12-06T23:30:36Z
parent: stimming-f492
---

Hard rule 3: a menu change. Tom said yes on 2026-12-06: 'bring in the icon for this thing', then 'Icon + Lab tile now'. Plan step 10 (docs/plans/planetarium.md). Model: stimming-w0va. Series stays null until stimming-gy43 lands outthere.

- [x] shared/menu/icons/planetarium.js from icons/spike/starchart-1/limb.js; its kit import becomes ./kit.js
- [x] all.js: the module, in menu order
- [x] toys.json: one entry, every field in order; nl, ipa, tag, accent, stage and tier from Tom
- [x] tech from node tools/techtags.mjs --write planetarium
- [x] index.html: the Lab tile, as hunks
- [x] Check ?lab in the pane: the tile shows first in Other; the icon draws
- [ ] Tom runs tools/favicons.mjs for shared/favicons/planetarium.png
- [x] Toy doc: identity and Known issues

## Notes

- 2026-12-06, Tom's picks: nl Planetarium, motto 'Every world keeps its own hours.', accent Earth blue, stage alpha, tier S. Series null until stimming-gy43.
- The gradient ids are plm-* so they never meet the spike's scl-* ids.
- The spike copy stays in icons/spike/starchart-1/ while the Star Chart icon round runs there.
- access.calm is false: the toy reads reduced(), not calm(), yet.
