# `explosion-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Explosion for WebGPU (three.js 0.186.1; stimming-b15g): the director.
- It plays a kind on parts that also work alone.
- `createExplosion({ THREE, TSL, renderer, cells, cell, boxMin, unit, soft })`, `await compile()`, then the calls of `explosion.ts`.
- `mesh` or `march(eye, dir, tEnd)` draws the smoke; `wave` draws the shock front in the host's background; `sun`, `sky`, `sunDir`, `bounce` are the place's light; `sync()` before each picture.
- `NOT_YET` lists the kinds that lack a part: quarry, implosion, paint, moon, asteroid.
- The card draws desert, ocean and underwater on it.
