---
# stimming-192q
title: 'Shared gobo: rail and gull shadows that sway with a boat''s swell'
status: in-progress
type: feature
priority: normal
created_at: 2026-12-14T01:00:22Z
updated_at: 2026-12-14T01:36:31Z
---

Tom (2026-12-13): the washer's Boat deck needs shadows that bob with the waves, to show a boat: the rail and stanchions, and gulls high above.

shared/gobo.js holds only leaf shadows. Extend it with shape layers, not a copy in the washer (AGENTS.md Direction).

- [x] Tom says yes to a shared edit (2026-12-13: an opt-in extension, conditionally invoked)
- [ ] gobo.js: a rail layer (top rail, stanchions, lifelines) as a mask, with a roll and pitch offset per frame
- [ ] gobo.js: a gull layer (a few soft bird shapes, high, so wide blur) that drifts across
- [ ] A bob and offset input on the rail layer; the toy passes its own swell values
- Rule (Tom, 16:53, via the orchestrator): a toy-specific extension goes into the module, never into the toy. The washer only calls gobo and passes its settings.
- [ ] fxlab card: gobo rail and gulls
- [ ] washer Boat deck: multiply goboT into the sun term
- [ ] docs: shared/AGENTS.md Files row, docs/toys/washer.md

## Dev rows rule (Tom, 2026-12-13)
- [ ] A devrows group for gobo-boat, inside the module (needs Tom's yes)
- [ ] Move the washer's boat values into the central per-toy presets once the Film chat (stimming-dagk) ships its API
