---
# stimming-7ney
title: 'Shared: Wet pane drop shadows (sun through drops onto inside surfaces)'
status: draft
type: task
priority: deferred
created_at: 2026-12-15T02:54:36Z
updated_at: 2026-12-15T02:54:36Z
parent: stimming-zf1e
---

Parked (Tom, 2026-12-14: 'lets park it as a bean'). An extension of wetglass-sim.ts: drops cast sun shadows with a bright caustic core onto surfaces inside the window.

Plan:
- [ ] Module: expose the drop layer (glass-space coverage and depth) and a GLSL helper that softens by glass-to-surface distance, adds the caustic core and faint wet-track traces
- [ ] Train ride (?pane=sim): call it where the sun lights the reveal, sill and wall patch; trace each point back along the sun to the glass
- [ ] shared/AGENTS.md row and the FX lab card (a test wall)
- [ ] Check in the pane: after rain, sun out

Cost: one texture read per sunlit pixel; about an hour of work, under 100 lines. Needs Tom's yes before the shared edit (rule 3). Rain on glass is locked and does not use it.
