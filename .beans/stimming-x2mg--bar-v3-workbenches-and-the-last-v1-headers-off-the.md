---
# stimming-x2mg
title: 'Bar v3: workbenches and the last v1 headers off the old bars'
status: in-progress
type: task
created_at: 2026-11-30T20:59:58Z
updated_at: 2026-11-30T20:59:58Z
---

Tom, 2026-11-30: "Yes, clean them". Follows stimming-9x7u (a task, so it cannot be the parent). Port or remove workbench code that reads Bar v2 parts. Move the last Lab pages that call initPage with no bar spec to Bar v3. Then remove the v1 header path (headerHTML, mouseKeys, howTip, v1 bar CSS) from shared/stim.js and shared/stim.css, and fix DESIGN.md and docs/plans/bar-v3.md.

## Checklist
- [x] Workbenches: accesslab annex, feedback and intro panels, annexlab round2, inventorylab, overview, introlab Classic notice, ascent looks page
- [ ] barlab: its shim mounts on Bar v2's shell, so it draws nothing; port or remove (needs a call)
- [x] v1 pages chunk 1: Spinning top, Zipper, Frost, Murmuration, Split-flap
- [x] v1 pages chunk 2: Orbits, Music box, String harp, Tesseract, Zen sand
- [x] v1 pages chunk 3: Sequin brush, Glow paper, Sunbeam dust, Night viaduct
- [x] v1 pages chunk 4: TV tree lab (Bar v3), TV tree channels and Icon lab (a plain back link: they have no stage)
- [x] Remove the v1 header path and its CSS (headerHTML, mouseKeys, howTip, choices, qualitySetting, the settings tray; the v1 bar, pill, header and nudge CSS)
- [x] DESIGN.md and docs/plans/bar-v3.md
