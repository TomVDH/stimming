---
# stimming-444t
title: 'Dépanneur: the layered rushing fog from White out'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-19T23:04:33Z
updated_at: 2026-12-28T23:19:11Z
parent: stimming-sayr
---

Tom, 2026-12-19: "we will most definitely get the layered rushing fog from white out here as well"

## Checklist

- [x] Find the fog in White out and check if it is a shared effect
- [x] Shared WebGPU twin, `shared/fogvolume-tsl.ts` (Tom, 2026-12-19: "ok")
- [x] FX lab card: Rushing fog WebGPU
- [x] Bring it in through the shared module, driven by the storm
- [x] Dev rows, link in DEV_WIRES, frame cost (0.8 ms)
- [x] The fog stands in the scene (Tom, 2026-12-19: "The fog rush needs to be spatial -- e.g. in the scne -- is it currently kind of a filter in front?"): it bends round the shop, the house and the window bars shade it, and it dims the flakes behind it
- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Tom's verdict

## Where the fog is

It is already a shared GLSL effect: `RUSH_FOG` in `shared/fogvolume.js` (`stimming-9n5m`), lifted from Whiteout and Window seat. This toy needs TSL, so `shared/fogvolume-tsl.ts` is its twin.

## Checks

- GLSL card against the TSL card, same scene: median difference 0.12 to 0.21 of 255, each layer alone and together.
- WebGPU, WebGL2 (`&gl`), phone size and reduced motion seen live.

## The fog in the scene

- New in the twin, off by default: `part`, `body`, `low` (Dev rows `rushbody`), a host `path`, and `seen()` for flakes. Whiteout on the card is unchanged: median difference 0.12 of 255.
- The history is 0.14 s, up from 0.09 s: it removes the hatching in dense gusts.
- WebGL2 fix: `seen()` loads the depth. Three.js 0.186.1 writes `textureLod` of a depth texture as a vec4, and the flakes did not compile.

## Summary of Changes

Built and live. Closed when Tom signed the toy off on 2026-12-28.
