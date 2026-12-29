# `noisetable-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Noise table (stimming-w1n5): `noiseTable(G, TSL)` gives a `noise(p)` with the numbers of `mx_noise_float()`, read from a table.
- Windows compiles it about ten times faster.
- `makeOutdoor(TSL, { G })` and `makeSurfaces()` use it.
- The table repeats after 64 cells.
- Measured on Sigma: 36 calls of `mx_noise_float()` took 10 s to compile, the same noise from the table 1 s.
