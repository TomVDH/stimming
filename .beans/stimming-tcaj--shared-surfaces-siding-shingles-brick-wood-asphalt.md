---
# stimming-tcaj
title: 'Shared Surfaces: siding, shingles, brick, wood, asphalt and gravel, and tower windows, with cards'
status: in-progress
type: task
priority: normal
created_at: 2026-12-25T19:13:00Z
updated_at: 2026-12-25T19:22:58Z
parent: stimming-nbht
---

Tom, 2026-12-25: "Move the paints". The question was: do I open a bean and move the alley's paints into the shared Surfaces module, with cards?

The alley diorama (stimming-ivh5) holds TSL paints of its own in eastvan/alley-paints.js. AGENTS.md, Paramount: every shader is a shared module.

- [x] The outdoor surfaces join shared/surfaces.ts: boards, shingles, brick, planks, pole wood, asphalt, gravel. Each stays usable with no bake
- [x] Tower windows. They stand in Surfaces as one more surface, not as a module of their own: one front, one card
- [x] A front for Surfaces (SURFACES_FX), Dev rows and a card with fifteen surfaces
- [x] The alley takes them and looks the same: 0.009% of the pixels differ by more than 2 of 255 (feature/stimming-fyt4)
- [ ] Tom's look at the cards
- [ ] WebGL2 half: surfaces-gl.ts has none of the new ones
