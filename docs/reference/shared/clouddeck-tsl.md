# `clouddeck-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The cloud deck for WebGPURenderer, on both backends.
- The low deck keeps `clouddeck.ts`'s shapes; each sample takes the sun that reaches its own height from `atmosphere-tsl.ts`, so cloud glows after the ground is dark.
- `set(values)` takes any of `CLOUDDECK_FX`'s keys (`clouddeck-fx.ts`, the front: cover, base, top, density, pattern, high sheet, and `deckCut()`, `deckTop()`, `deckLight()`, the shape rules both twins follow); the `clouddeck` group in `DEV_ROWS` is the same list.
- The high sheet turns red from below after sunset.
- `over()` lays it on the sky, `mirror()` on reflections and fill light, `shade(P)` on the ground.
- Draw until `settled()`.
- Its card is the Clouds card's Cloud deck model (`shaderbench/cloudsbench.js`), in the Albedo scene.
