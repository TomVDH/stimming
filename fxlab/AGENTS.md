# fxlab/

Workbench for the shared shader bundles (`docs/plans/shared-shaders.md`). `noindex`.

- The bar walks one module at a time (`bench.js`): Glow, Grade, Output, Flare, Flash guard, Daytime, Clouds, Smoke, Precip and Plain. `?m=<id>` opens one.
- Each module has three tabs. Tune: its own test scene and knobs, with a tick per toy value. Toys: each toy that loads it, the values it passes, Load. Copies: side-by-side checks (Compare) and own copies found in toys.
- More holds All together (every bundle on one window scene, each on a switch) and All checks (every check, Sky included).
- A check runs a toy's own copy (left) beside the shared module (right), raw WebGL2 or a three.js `ShaderMaterial`, with a difference readout.
- A new bundle in `shared/` gets a card in All together. `node tools/stackaudit.mjs --write` writes `data.json`.
- The look is the toy desk's: `../accesslab/desk.css` tokens, one bar, a facts line, the control grid, hairline rows. The page leads with the picture.
- A toy adopts a bundle in its own chat, never from here.
