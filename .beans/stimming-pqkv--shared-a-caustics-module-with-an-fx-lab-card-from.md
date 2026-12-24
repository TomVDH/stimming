---
# stimming-pqkv
title: 'Shared: a caustics module with an FX lab card, from Caustic pool'
status: todo
type: task
created_at: 2026-12-24T05:19:53Z
updated_at: 2026-12-24T05:19:53Z
parent: stimming-nrme
---

Tom: "caustics themselvs need to be come shared FX module". His order (2026-12-13): the shared caustics card first, with Pool as the reference.
A change in `shared/` needs Tom's yes before the edit.

The source is the pool's own effect: a mesh of light rays through the water, brighter where the mesh shrinks, with split colours (`CAUS_VS`, `CAUS_FS` in `pool/src/main.ts`).

- [ ] Spike: what goes in and out, so raw WebGL2 toys (pool, ice, snow) and three.js toys (beer, aquarium) can both use it
- [ ] The module, for raw WebGL2 first
- [ ] The FX lab card and its Dev rows
- [ ] Rows in `shared/AGENTS.md` and `docs/standards/shared-fx.md`
- [ ] Tom's look at the card
