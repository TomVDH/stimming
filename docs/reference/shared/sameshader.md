# `sameshader.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Same shader (stimming-w1n5): `sameShader(GPU, TSL, scene)`, once before the first compile.
- Plain materials that differ only in which pictures they have share one shader.
- A white pixel fills each empty place, a picture in two places gets a twin, and one-sided and two-sided parts share a normal.
- `{ clear: true }`: opaque and see-through parts share too. An opaque part then leaves its picture's alpha in the frame, so use it only where nothing reads that alpha.
- three.js writes the light code of the first shader it builds in other words than the rest. Put a part that shares its shader with nothing first in the scene.
- The image stays the same. Dépanneur went from 35 large shaders to 17.
- `tests/sameshader.test.mjs`.
