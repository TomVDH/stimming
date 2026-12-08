---
# stimming-k9c0
title: 'Star Chart: the tray shows the rendered alpha portraits'
status: in-progress
type: task
priority: normal
created_at: 2026-11-30T18:15:35Z
updated_at: 2026-12-07T04:51:03Z
---

Tom: 'Yes, swap them in' (2026-11-30). The live tray uses the portraits from scene-portrait.js and portrait-frame.js, as on spike-identity.html, in place of the old thumbnails.

- [x] Wire the portraits into the tray
- [ ] Hover loop on tray items (not built; ask Tom)
- [ ] Check live; idle and reduced motion
- [x] Docs: starchart.md

- 2026-12-06: the tray fell back to the flat icons. The portrait frame lacked values the renderer gained later (CME, tap hit, puff, clumps, accretion, the stream path in the donor frame), so the render threw on the first star that read one. portrait-frame.js now sets them; all 51 portraits render. Tom: 'Yes, fix it'.
