---
# stimming-6sk7
title: 'Menu: split the inline icon script into ES modules'
status: completed
type: task
priority: normal
created_at: 2026-12-01T04:00:02Z
updated_at: 2026-12-01T04:19:35Z
---

Tom, 2026-11-30: the inline icon script in index.html (about 10,400 lines) is "deadly". Move it into shared/menu/icons/ as ES modules, with no visible change. One entry draws one toy's live icon into any svg, for the annex. Plan: docs/plans/menu-icons-split.md.

- [x] Plan, Tom's yes
- [x] Step 0: kit, boot, mount entry; first slice proves it
- [x] Move the icons (one run, Tom: no slice checks)
- [x] Step 9: delete the inline script, update docs
- [x] Note for the annex chat

## Summary of Changes

- 167 icon modules in shared/menu/icons/, plus kit.js, defs.js, all.js and mount.js.
- shared/menu/icons-menu.js draws them and wires the shelf; it loads before dial.js.
- The inline script keeps GSAP set-up and the title letters only. index.html: 15,291 to about 2,260 lines.
- Dead drawers slime, cube, peel, ulam and gears are gone.
- Every tile at rest matches the baseline hash, except Postcard and Crossing (timed start motion).
- mountIcon(svg, id) draws a live icon on any page.
- The icon modules are out of npm run check: they were unchecked inline code.
