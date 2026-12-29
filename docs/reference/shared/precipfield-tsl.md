# `precipfield-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Rain and snow particles for WebGPURenderer (stimming-kck6): `makePrecipFieldTSL(TSL)` gives `precipfield.js`'s `PRECIPFIELD` as TSL functions, without the `pf` prefix (`flutter`, `place`, `px`, `coc`, `width`, `planeCorner`, `streak`, `spread`, `phase`, `point`, `cover`).
- `PF_KINDS` stays in `precipfield.js`.
- `streak` returns `{ pos, q, len, w }`.
- WebGPU depth runs 0 to 1, so a toy clamps the streak z at 0, not -1.
- Sonder's rain (`sonder/gpu/precip.js`) is the first user.
- The build writes `precipfield-tsl.js`.
