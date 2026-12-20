---
# stimming-1s6t
title: 'Shared: walking figures on WebGPU, shared/figures-tsl.ts'
status: todo
type: feature
tags:
    - toy:depanneur
created_at: 2026-12-19T13:08:21Z
updated_at: 2026-12-19T13:08:21Z
blocking:
    - stimming-sayr
---

Tom, 2026-12-19: yes ("Approve with figures"), for Dépanneur (`stimming-sayr`).

`shared/figures.ts` draws people as GLSL distance shapes for three.js 0.170. A WebGPU toy cannot paste it.
Port it to `shared/figures-tsl.ts` for three.js 0.186.1, as `precipfield-tsl.ts` and `flare-tsl.ts` do: the maths line for line, namespaces passed in, WebGPU and the WebGL2 backend.

- [ ] `makeFigures(TSL)`: the parts of `FIG_GLSL`, `FIG_CARD_VS` and `FIG_INK`
- [ ] The same builds, poses and spots (`WAIT_BUILDS`, `WAIT_POSES`, `figureCards`) come from `figures.ts`, not a copy
- [ ] Same frame as the GLSL: a shift of 1/255 on a few pixels at most
- [ ] Row in `shared/AGENTS.md` (Files)
- [ ] `figures.ts` and its users are unchanged
