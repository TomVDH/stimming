# `raygi-gl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Hands the ray-traced light to a WebGL2 toy (stimming-v2hp).
- `rayDevice(lost)` gives a WebGPU device, or null.
- `await makeRayPicture(gl, device, gi)` gives `size(w, h)`, `pack(encoder)` after the last `gi.frame()`, and `take()` after the submit; `target.tex` is then the light, with the depth in alpha.
- It takes texture unit 0.
- The light crosses on an 8-bit canvas, 16 bits a channel.
- Used by Rose window and Caustic pool.
