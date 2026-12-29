# `tonemap.ts`, `aces2.ts`, `colourspace.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The grade’s maths, with no DOM or GPU.
- `toneCurve(look)`: none, soft knee, Reinhard, Hable, ACES (Narkowicz), ACES (Hill), ACES 2.0, AgX, PBR Neutral, each checked against published values in `tests/grade.test.mjs`.
- `aces2(nits, primaries)` is the Academy output transform and loads only when picked.
- `colourspace.ts`: matrices, sRGB and white adaptation.
