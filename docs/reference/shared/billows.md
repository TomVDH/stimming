# `billows.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The WebGL2 twin (three.js 0.170) on `fluid3d.ts`: the lobes and how they ride, with no light and no march.
- `createBillows(THREE, renderer, fluid, { cells, tiles, per, noise })`; paste `BILLOWS_GLSL` after the gas's `head` and spread `uniforms`.
- Explosion is the reference, so Volcano uses it too.
- Front for both: `billows-fx.ts`.
