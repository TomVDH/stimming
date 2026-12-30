# `atmosphere-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The WebGPU half of `atmosphere.js`, every bounce on, with a haze layer and smoke: `smoke` is its optical depth, and it reddens a low sun.
- `sunAt(h, mu)` gives the sunlight that reaches a height, for clouds.
- The Shader bench's Albedo scene is its test bed (`shaderbench/scenes/spike.html?scene=albedo`).
