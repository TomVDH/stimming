# `surge-tsl.ts`, `surge.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Surge, a dense cloud that runs over the ground: an ash flow, an avalanche, a dust front (stimming-y4rj).
- `surge-tsl.ts` is the main version, for WebGPU; `surge.ts` is its WebGL2 twin (three.js 0.170), with `SURGE_GLSL` for the host's own march.
- `createSurge()`: `over(height, box, starts)` reads any ground once, `to(seconds)` moves the clock (below 0 it is off), `set` takes `SURGE_FX`, `take` takes the light, `uSgFire` lights it from one point.
- The GLSL host may define `SG_LIGHT(p, open)` for more light, then calls `sgMarch(eye, dir, tEnd, tHit)`.
- `surge-map.ts` has no renderer: `surgeMap()` says when the front reaches each place, from an energy line, and `surgeAt()` reads it.
- A knob in `SURGE_RUN` needs a new map.
- Front: `surge-fx.ts`.
- Volcano is the reference.
- Its `shaderbench/` card is Surge.
- `tests/surge.test.mjs`.
