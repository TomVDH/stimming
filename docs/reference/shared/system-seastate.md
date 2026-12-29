# `system-seastate.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The Sea (stimming-wzhc): `makeSea({ weather, from, state, pace, grain })`.
- It gives `seaState` (the storm, or the toy's own recipe, 0 to 1) and `seaTime` (the water's clock, at `pace`).
- `join({ sea })` sets the open sea's weather, only when it moves by `grain` (each `set()` builds the spectra again).
- `join({ water: now => ... })` gives the lake `seaTime`, `lakeSwell`, `lakeChop`, `lakeSets` and `rings`.
- It imports no effect.
