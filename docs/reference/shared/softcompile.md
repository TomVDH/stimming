# `softcompile.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Soft compile (stimming-w1n5): `softCompile()`, once before the first WebGL2 context.
- Firefox and Zen lack `KHR_parallel_shader_compile`, so the first question about a shader stops their page. A fence answers in its place, and the page keeps moving. One fence stands at a time, because each one is a parcel too. No shader is ready until all sent ones are: three.js then asks for the link status, and Firefox answers that behind all other work. three.js needs no change.
- Firefox also stops the page past about 70 parcels of unanswered work (a parcel is 100 kB, or one upload): `await room(gl)` waits when a group is full, `full(gl)` tells it.
- `soft(gl)` is true for a context that needs this.
- `warmDraw()` and `compileTogether()` do this by themselves.
- `tests/softcompile.test.mjs`.
