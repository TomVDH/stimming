---
# stimming-zc7w
title: 'Reflection probe: the car vanishes in Zen; the bench opens on WebGL2 there'
status: in-progress
type: bug
priority: high
created_at: 2026-12-29T01:20:00Z
updated_at: 2026-12-29T01:20:00Z
parent: stimming-sluc
---

Tom, 2026-12-29: "a number of the new toys crash on Windows again.." and "car model also wont show jfc".

Tom's screenshot from Zen on Sigma: the lane and the car's shadow draw, the car does not.

## Cause

`shared/reflectprobe-tsl.ts` wrote `smoothstep( 0.55, 0.85, 1.0 )` into every material that mirrors: the matte light's level is the plain number 1. Firefox's shader checker (naga) rejects smoothstep() of plain numbers: "Abstract types may only appear in constant expressions". Chrome accepts it. Firefox then drops each such material, so 21 of the card's 93 shaders failed: all the car's lit parts. The shadow and the lane do not mirror the probe.

Second fault: `shared/backend.ts` sends Firefox browsers to WebGL2, because WebGPU froze Zen on Windows (stimming-n4iu). The bench set `backend: 'webgpu'` on every card with two backends, so this card ran WebGPU in Zen. The page's WebGL2 switch did not reach such a card either.

## Work

- [x] The level is a shader variable. naga 31.0.1 on the card's captured WGSL: 21 of 93 fail before, 0 of 93 after
- [x] `startValues()` takes the page's backend from `forceGL()`; the page switch shows it and can leave it (`?gpu`)
- [x] Surfaces takes the same rule
- [x] Emmerich takes it too: it was the only toy with a WebGL2 path and no rule. `tests/backend-rule.test.mjs` fails when a new page skips it
- [ ] Tom's look in Zen on Sigma: `shaderbench/?m=compact`, then `?m=compact&gpu`

Cards with no WebGL2 half (Jet, Nuke, Probe GI) still open on WebGPU in Zen.
Dépanneur has 4 shaders of 116 with the same fault. It runs on WebGL2 in Zen, so it shows only with `?gpu`. Not changed here.
