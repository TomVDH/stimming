---
# stimming-alh9
title: 'Albedo: live menu icon, intro logo, and the move to Slate'
status: completed
type: task
priority: normal
tags:
    - toy:albedo
created_at: 2026-12-07T06:16:04Z
updated_at: 2026-12-14T20:05:56Z
parent: stimming-rdgr
---


Tom, 2026-12-06: "can we get an icon for albedo for menu and intro -- we will put on slate".

- [x] Slate: "slate": true in toys.json (Tom's ask)
- [x] Icon round 2 (icons/spike-albedo-2.html): Current, A and D, from the toy as it is now
- [x] Icon round 3 (icons/spike-albedo-3.html): Tom, 2026-12-06: "all icons suck -- sweeping white town icon"; A, white towers from the roofs; D, three towers step up
- [x] Tom's pick on the icon sheet: round 3, A (Tom, 2026-12-06: "A shaded object albedo 3")
- [x] Live menu icon: shared/menu/icons/albedo.js, reacts to the pointer; all.js; the tile in index.html
- [x] Intro logo: shared/emblems/albedo.svg; "emblem" in toys.json
- [x] Favicon: Tom ran tools/favicons.mjs; the first two runs came out blank (the server on port 8000 reset some menu module requests), the third drew the towers
- [x] Docs: docs/menu.md (Albedo gets icon code), docs/toys/albedo.md

## Summary of Changes

- Albedo moved to Slate.
- Icon rounds 2 and 3 on the sheet; Tom picked round 3 A: white towers seen from the roofs, sky-blue glass, a red pipe.
- Live module `shared/menu/icons/albedo.js` (the pointer sweeps the view), the Lab tile, the intro logo `shared/emblems/albedo.svg`, the favicon, the pick in `icons/picks.json`, and the docs.
