---
# stimming-ugvc
title: 'Advanced graphics: the same light switches in every toy'
status: in-progress
type: feature
created_at: 2026-12-28T03:37:57Z
updated_at: 2026-12-28T03:37:57Z
---

Tom, 2026-12-27: "ensure that RTX / GI / SSAO are separate settings under advanced graphics (need to find a way to gracefully standardize this for every toy that uses or rt or gi etc".

## The standard

- One shared module names the switches, `shared/graphics.ts`: Global illumination, Ambient occlusion, Ray tracing, Screen reflections. Same words, same order, same tips in every toy. A toy lists the ones that it has.
- The shell draws them under one head in the Settings, "Advanced graphics" (`BarSpec.graphics`). It starts shut.
- A toy with levels of detail sets all the switches from the level. A switch that the viewer changes later stays as they left it, until they pick a level again.
- Screen reflections rest while ray tracing is on.
- The shell saves them as `stimming.<toy>.gfx-<switch>`.

## Toys with such light

- [x] Transit hub, all places: all four
- [ ] Dépanneur: global illumination, ambient occlusion, screen reflections
- [ ] Rose window: global illumination, ray tracing. Its Dev row "Model" picks probes or rays now
- [ ] Caustic pool: global illumination by rays
- [ ] Canal at dusk, Tablecloth yank, Emmerich: ambient occlusion

One toy at a time, each with Tom's look (AGENTS.md, rule 5).

## Steps

- [x] The module, the shell's head, tests
- [x] The diorama kit: bounced light and rays apart (`uGi`, `uFull`)
- [ ] Tom's look
