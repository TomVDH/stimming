# `lightloop-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Light loop (stimming-w1n5): short light code for a scene with several lamps, on WebGPURenderer and its WebGL2 backend.
- `renderer.lighting = loopLights(GPU, { most })` sends the plain lamps through one loop. three.js writes out each lamp in each lit shader.
- `lampLoop(lights, most)` does the same for a material with lights of its own.
- `softTaps(TSL, ...shadows)` keeps three.js's soft shadow, but turns its five samples together. Call it before the light's first draw.
- A lamp with a shadow or a picture keeps its own code. The light stays the same.
- The loop ends at `most`, whatever the count says.
- three.js writes the lights in the order in which their nodes came. Make the lamps and their lights nodes in one order, or equal materials get two shaders.
- `tests/lightloop.test.mjs`. East Van's View is the reference.
