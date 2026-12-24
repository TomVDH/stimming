---
# stimming-18dc
title: 'Shared FX: the WebGPU cloud deck seen from above'
status: todo
type: task
created_at: 2026-12-23T12:02:28Z
updated_at: 2026-12-23T12:02:28Z
parent: stimming-o22d
---

Window seat flies at 11 km. `clouddeck-tsl.ts` only draws cloud above the eye: its march needs a ray that goes up (`d.y > 0.001`), and `reach()` finds only a layer above the eye. The high sheet and the small sky map have the same limit.

- [ ] Tom's yes to the change in `shared/` (rule 3)
- [ ] The march takes a ray that comes down into the deck, or crosses it, on the curved Earth
- [ ] The ground stops the ray; the deck shades the ground
- [ ] Albedo and the Clouds card draw the same as today
- [ ] A view from above on the Clouds card
- [ ] shared/AGENTS.md and docs/plans/clouddeck.md
