# `caustics.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Caustics: the light that moving water gathers on a floor, on raw WebGL2 and `gl.js` (stimming-pqkv; Tom, 2026-12-23: "Build the shared effect").
- A grid of light rays bends at the water and lands on a level floor; the light is bright where the grid shrinks.
- Each colour has its own index, so lines get fringes.
- `makeCaustics(gl, { surface, tint, values })` takes the host's GLSL: `csSurface(p, uv)` (height, then slope) and, as an option, `csTint(p, uv)` (the light let through, for floaters, foam and the pool's edge).
- Pass `programs` to `linked()`; `size(w, h, scale)` sets the grid; `draw({ area, depth, light, host })` draws the map when the water moves, and `host(prog)` sets the host's uniforms and textures.
- A receiver pastes `glsl` and calls `csLit(csAt(csPoint(P)))`; `bind(prog, unit)` takes one unit.
- One map serves floor, walls and objects.
- No three.js version yet.
- Front: `CAUSTICS_FX` in `caustics-fx.ts`.
- Reference: Caustic pool.
