# `litter-fx.ts`, `litter-tsl.ts`, `litter.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Leaf litter (Tom, 2026-12-26: "Build the leaves"; stimming-zgev): one fallen beech, willow or maple leaf, a twig, a blossom petal, a maple key, a bark chip or a dead bee, up close, from its local point; no image.
- `makeLitter(TSL)` on WebGPU, `LITTER` with `litterUniforms(values)` on WebGL2; both draw one picture.
- `trace` meets the curled sheet with a ray, `shade` gives colour, normal, roughness, transmission, a wet film and beads, `light`, `fill` and `gloss` light it, `dist` is the outline alone for a shadow or a caustics mask.
- The host places the pieces, finds the nearest and owns the lights.
- Card: Leaf litter.
