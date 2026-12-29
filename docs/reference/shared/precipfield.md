# `precipfield.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Rain and snow as particles in the world, lit by lamps: streaks, blur discs, the forward lobe.
- `PF_KINDS`: rain, drizzle, downpour, sleet, snow, hail and none, each a preset with a count and a light gain.
- Each toy keeps its crowds, lights, light scale and depth test.
- Whiteout is the reference; the `shaderbench/` World precipitation card.
- Its front is `precip-fx.ts`.
