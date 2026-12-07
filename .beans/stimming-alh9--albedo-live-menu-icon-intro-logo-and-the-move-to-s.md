---
# stimming-alh9
title: 'Albedo: live menu icon, intro logo, and the move to Slate'
status: in-progress
type: task
priority: normal
created_at: 2026-12-07T06:16:04Z
updated_at: 2026-12-07T06:41:06Z
parent: stimming-rdgr
---

Tom, 2026-12-06: "can we get an icon for albedo for menu and intro -- we will put on slate".

- [x] Slate: "slate": true in toys.json (Tom's ask)
- [x] Icon round 2 (icons/spike-albedo-2.html): Current, A and D, from the toy as it is now
- [x] Icon round 3 (icons/spike-albedo-3.html): Tom, 2026-12-06: "all icons suck -- sweeping white town icon"; A, white towers from the roofs; D, three towers step up
- [x] Tom's pick on the icon sheet: round 3, A (Tom, 2026-12-06: "A shaded object albedo 3")
- [x] Live menu icon: shared/menu/icons/albedo.js, reacts to the pointer; all.js; the tile in index.html
- [x] Intro logo: shared/emblems/albedo.svg; "emblem" in toys.json
- [ ] Favicon: Tom runs tools/favicons.mjs (it launches a browser). The 2026-12-06 run came out blank: the Python server on port 8000 reset some of the menu's module requests, so no icon drew; the old PNG stays
- [x] Docs: docs/menu.md (Albedo gets icon code), docs/toys/albedo.md
