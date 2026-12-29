# `backend.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Backend choice and start for WebGPURenderer toys (three.js 0.186.1; Tom, 2026-12-13: yes).
- `forceGL(search, ua)`: Firefox and `?gl` take WebGL2, `?gpu` takes WebGPU.
- `visibleDeadline(ms, next)`: a start deadline that counts drawn frames only.
- `startRenderer(WebGPURenderer, options)` returns `{ renderer, backend }`.
- `hasWebGPU()` for a compute path with no WebGL2 version.
- `canWebGPU()`: an adapter and a spare canvas that takes a WebGPU context; `startRenderer` probes with it, since a toy canvas whose WebGPU context fails takes no WebGL2 context after.
- Strict TypeScript; the build writes `backend.js`.
- `tests/backend.test.mjs`.
- Star Chart is the reference; Cauldron, Beer, Ramen, Deep Field and Planetarium take `forceGL` and `visibleDeadline` from it.
