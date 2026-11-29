# fxlab/

Workbench for the shared shader bundles (`docs/plans/shared-shaders.md`). `noindex`.

- "All effects" stacks every bundle on one window scene, each on a switch with its sliders.
- A new bundle in `shared/` gets a card in the stack.
- The page leads with the picture. Controls stay out of its way.
- "One module" draws one module on its own test scene (`bench.js`): Daytime and Clouds now; Smoke and Precipfield move in from `modlab/`.
- "Check a copy" runs a toy's own copy (A) against the module (B), raw WebGL2 or a three.js `ShaderMaterial`, with a difference readout.
- Each card has a Toys fold: the toys that load its module, the values each passes, and own copies. `node tools/stackaudit.mjs --write` writes `data.json`.
- A toy adopts a bundle in its own chat, never from here.
