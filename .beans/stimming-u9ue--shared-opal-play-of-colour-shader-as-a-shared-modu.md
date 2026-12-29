---
# stimming-u9ue
title: 'Shared opal: play-of-colour shader as a shared module with an FX lab card'
status: completed
type: task
priority: normal
tags:
    - toy:opal
created_at: 2026-12-14T03:16:35Z
updated_at: 2026-12-14T20:13:49Z
parent: stimming-e74b
---

Tom, 2026-12-13: 'Yes, go' to a shared opal shader bean (first-wave answer 3: the opal shader becomes a shared FX card). Opal turn is the first caller.

- [x] Lift Opal turn's play-of-colour shader into shared/opal.ts (or .js per shared/ conventions) as a part with stone presets
- [x] Stones: black opal, boulder, fire opal, crystal, Ethiopian
- [x] FX lab card fxlab/?m=opal
- [x] DEV_ROWS group in shared/devrows.js
- [x] shared/AGENTS.md Files row and docs/standards/shared-fx.md map row
- [x] Opal turn calls the module; its own copy is removed
- [x] Opal turn: Stone row and Cut row (cabochon, oval, freeform)

## Summary of Changes

- shared/opal.js: OPAL_GLSL part (host defines opalRim, calls opalInside), five stone presets, cell table, opalGL upload/bind.
- FX lab card opal (Matter group, fxlab/opalbench.js): Stone, tilt, lamp and module rows.
- DEV_ROWS.opal: 16 rows; Opal turn shows them in ?dev.
- Opal turn: Stone and Cut rows (opal/src/cuts.ts); its shader copy is gone.
- Checked in the pane: all five stones and three cuts render; the card renders.
- Open: Freeform is two domes, so a soft crease and two highlights show. tools/stackaudit.mjs FX list and fxlab/AGENTS.md lack an opal line.

## Final slate

Tom, 2026-12-13: locked. Only controls, copy or annex work. Sealed once the annex is furnished.
