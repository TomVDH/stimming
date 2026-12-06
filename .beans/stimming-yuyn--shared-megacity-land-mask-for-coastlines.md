---
# stimming-yuyn
title: 'Shared: Megacity land mask for coastlines'
status: completed
type: task
priority: normal
created_at: 2026-12-06T21:58:59Z
updated_at: 2026-12-06T22:04:28Z
---

Tom, 2026-12-06: "use an island city state layout so we can have water that the city is on the other side of"; picked the shared land mask (hard rule 3 yes, in chat).

makeGrid and makeMegacity take an optional land(u, v) test. A block is a block only when its centre is on land. Claims, plain buildings, streets and traffic follow. Left out, every block is land, so Tarp wrap draws the same city.

- [x] roads.js: makeGrid takes land; inside() checks it
- [x] city.js: makeMegacity passes land through
- [x] Tarp wrap draws the same city (counts)
- [x] shared/AGENTS.md row and docs/toys/tarpwrap.md file table

## Summary of Changes

- `makeGrid({ land })` in roads.js: a block exists only when `land(u, v)` holds at its centre. Claims, plain buildings, streets and traffic all go through that one test.
- `makeMegacity(U, keep, { land })` in city.js passes it on. Left out, every point is land.
- Tarp wrap config, built in the pane after the change: 2,508 parts, 1,933 vehicles, 1,952,164 triangles, the same as the counts in stimming-wks8.
- First user: Albedo's island (stimming-rdgr).
