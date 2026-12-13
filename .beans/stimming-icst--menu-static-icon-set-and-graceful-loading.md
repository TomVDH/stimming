---
# stimming-icst
title: 'Menu: a static copy of every icon, and graceful loading with fallbacks'
status: in-progress
type: task
created_at: 2026-12-13T10:40:00Z
updated_at: 2026-12-13T10:40:00Z
---

Tom, 2026-12-13: "we want graceful preloading etc -- and we want static fallbacks of our icons too -- all must be anticipated for".
That message is Tom's yes for the shared/ change (AGENTS rule 3).

- [x] tools/iconstatic.mjs: each icon module at rest as shared/menu/icons/static/<id>.svg, plus index.json
- [x] Static copies checked side by side with the live icons (all 180)
- [x] tools/stills.mjs writes shared/stills/index.json; the file made now from the folder
- [x] Series page (bean stimming-scpg): live icon, static icon, still, first letter; no request for a file that does not exist
- [x] Series page: data and code preloaded; the TV builds after the entrance; still-only TV without WebGL; one quiet line when the data fails
- [x] Failure checks: no static icons, nothing at all, no GSAP, no data, slow lists, no WebGL
- [ ] Tom judges the page
- [ ] Menu dial paints the static icons first (not asked yet; one thing at a time)
