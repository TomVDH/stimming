# `gobo.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Gobo: the shadow of leaves in the sun, as a light mask (raw WebGL2; Tom, 2026-12-06: "may be reused as gobos"; "primarily about the shadowing").
- Four shadow controls, 1 is the toy's own: cover (`growLeaves`), soft and depth (`render`), size (`goboSun`).
- `goboSun(az, el, size)`, `growLeaves(seed, { cover, kind })` (`LEAF_KINDS`: default, oak, maple, birch, palm, fern, blossom; default is Leaf shadows' own leaf; palm and fern make the near layer a frond, blossom puts flower clusters on the twig; a kind also sets the near twig: opposite pairs, stalk length, node gap, thickness), `goboWind(tree)` (the branch springs, the gust fronts, the phases), `goboRenderer(gl, { tree, sun })` (the leaf pass and the sun-disc blur into `far` and `near` masks), and `GOBO` (`goboT()` in the lit pass).
- `render({ lean })` shifts each layer by its distance times lean, for a swaying lamp.
- `render({ filter })`: `'clean'` (half-float masks, taps from mips: no speckle in soft shadow) or `'v1'` (the default: 8-bit masks, the extraction's pixel-identical proof).
- Leaf shadows is the reference and runs `'clean'` (Tom, 2026-12-06).
- Front: `GOBO_FX` (`gobo-fx.ts`).
