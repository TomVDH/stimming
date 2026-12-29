# `raygi.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Ray-traced GI: bounced light by path tracing, on WebGPU compute with no three.js (stimming-v2hp; Tom, 2026-12-23: "can we make this toy webgpu raytracing gi").
- Rays march the host's distance field.
- `await makeRayGI(device, { scene, layout, far, values })` takes the host's WGSL: `giMap(p)`, `giAlbedo(p, n)`, `giLight(p, n)` (direct light with its shadow) and `giSky(d)`; the host's uniforms stand in bind group 1.
- `size(w, h)` once and on a resize; `frame(encoder, camera, group)` adds light paths and gives false at the sample limit, when it costs nothing.
- `reset()` on a light change only; a camera move keeps the light that still shows.
- `reset(16)` keeps 16 old samples, for a light that moves slowly.
- `giLight` may call `rgRandom()` to pick one lamp of many.
- A receiver pastes `wgsl(group, binding)`, binds `entries(binding)` and calls `giAt(p, n, uv)`.
- Flat mirrors: pass `mirrors: { count, keep }` and give `giFold(p)`, `giTurn(p, v)` and `giPass(p, d)`; a ray then runs on into the mirror's image.
- `near` lets bounced rays stop sooner in a costly field.
- `fade: true` dims the light on its way: give `giFade(t)`, for water.
- `place: true` lights a map of surfaces and needs no camera: give `giPlace(uv)`, the point and the normal.
- A scene that moves never gathers samples, so it stays on the denoiser alone.
- The caller falls back to `probegi.ts` with no WebGPU.
- Front: `RAYGI_FX` in `raygi-fx.ts`.
- The second model on the Scene GI card.
- References: `rosewindow/rays.js` (a view), `pool/src/rays.ts` (a map of surfaces).
