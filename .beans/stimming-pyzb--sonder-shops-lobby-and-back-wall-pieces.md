---
# stimming-pyzb
title: 'Sonder: shops, lobby and back-wall pieces'
status: in-progress
type: task
tags:
    - toy:sonder
created_at: 2026-12-19T11:43:38Z
updated_at: 2026-12-19T11:43:38Z
parent: stimming-yl9h
---

Tom, 2026-12-19: 'start on the shops and lobby pls -- pieces by back wall and expand'.

- [x] Shops: twelve kinds, a dépanneur among them (Tom, 2026-12-19: "have like a deppanneur somewhere in there too"), each dealt from places by the shop's number (shop.js)
- [x] Lobby: lifts that open, reception, post boxes, lounge, feature walls
- [x] Back-wall pieces for homes as real shapes, not flat cards (hobby.js)
- [x] Sheet cells and tests
- [ ] Tom looks

## Notes

- Cold compile of the room shader on Windows (D3D compiler, one run, measured outside the browser): 246 s before this work, 389 s after its first version. The cost grows faster than the size.
- Doorway, door and hall-wall painters now have one call each, and the goods loop is no longer written out twice.
- The sheet compiles only the painters a group shows (`UNSEEN` in `sheet-patch.js`): Street level opens in about 65 s cold.
- The real toy still compiles the whole shader. A split into programs for homes, street and offices would cut it.
