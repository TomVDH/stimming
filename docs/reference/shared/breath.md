# `breath.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Breath (stimming-w1n5): `await breath()` between two steps of a long build lets the page draw, at most every 40 ms.
- `each(list, make)` maps with breaths; `inBreaths(generator)` runs one long job in parts.
