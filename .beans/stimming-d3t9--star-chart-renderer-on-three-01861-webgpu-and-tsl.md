---
# stimming-d3t9
title: 'Star Chart: renderer on three 0.186.1 WebGPU and TSL, with a WebGL2 fallback'
status: completed
type: feature
priority: normal
tags:
    - toy:starchart
created_at: 2026-12-13T11:30:03Z
updated_at: 2026-12-14T19:52:36Z
parent: stimming-f492
blocking:
    - stimming-ob15
---


Tom, 2026-12-13: 'Migrate Star Chart' and yes to a shared backend helper.
Stage 2 and 3 of the migration (thread: migrate Star Chart). Stage 1, the catalog kit, is done (stimming-6ym9, stimming-w6ua).

- [x] shared/backend.ts: backend choice, start deadline, start helper, WebGPU probe (strict TS, built to .js)
- [x] Price and order the passes: render.ts holds about 3,800 GLSL lines (FINAL 1,413, SKY 778, HOLE 471, VOL 265); fluid.ts 8 programs
- [x] Renderer shell on WebGPURenderer; each pass checked against today's frame on both backends
- [x] Tom looks per pass; PR to main (PR 163 merged at e5f2a0d3e, Tom 2026-12-14)

## Progress 2026-12-13

- [x] Shared TSL star kit (bean stimming-1q7t)
- [x] Shell: starchart/src/gpu/render.ts behind ?tsl draws the Sun's disk, corona and film grade on WebGPU and WebGL2
- [x] backend.ts probes a spare canvas before WebGPU (canWebGPU), so a failed WebGPU context falls back to WebGL2
- [x] Bloom and the final pass
- [x] Strands (loops), volumes, holes, the other stars

## Paused 2026-12-14

Tom concluded the thread. Next: Stage 3d (loops, volumes, holes, other stars), then Stage 4. PR 159 stays draft.

- Fixed: Epsilon Aurigae's faint round sheet. The live volume march had no RB bound (3.5 R), so the slab's reach showed as an edge. The march now stops haze and corona at RB, as the GL bake does.

## Progress 2026-12-14 (PR 163)

- [x] Bloom and the final pass: shared Film's finish, starfield, glare, far glow, kernel cores, shimmer, warble, gate weave
- [x] Strands (loops), volumes, holes, the other stars
- [x] Final-pass scenes in gpu/final/: bodies and the ship, events, far scenes, lens scenes, nebulae with their 192³ dust bakes
- [x] Volume: a binary's gas and a pulsar's beams; RB bound
- [x] Light rays; black-hole debris (swirl, tidal streaks); hole frame blend and Catmull-Rom upsample; heliopause ripple
- [x] Lens flare: shared/flare-tsl.ts (stimming-wzaj)
- [x] Dust puffs: shared/volnoise-tsl.ts (stimming-7t7a)
- [x] Per-star halation tint and disc dirt light: shared/film-tsl.ts (stimming-ftax)
- [x] Volume and stream bakes: speed only; moved to stimming-gdb1
- [x] Fluid probe (?fluid spike): moved to stimming-gdb1
- [x] Stage 4: preloading, graphics controls, TSL as the default. Dev rows per shared module stay with their module beans.

## Handoff 2026-12-14

The thread closed here; local chats take over from commit 4df3bc389 on feature/stimming-d3t9 (draft PR 163).
Next, in order:
1. Stage 4 preload: build each TSL pass shader while the page loads (renderer.compileAsync, or one warm draw per quad). Loads take 60 to 100 s today.
2. Check on the WebGL2 fallback (?tsl&gl): the Sun's far streak, VY CMa and WR 124's puffs.
3. Graphics controls; then TSL as the default (Tom's call). Keep the PR a draft until parity.
Optional, speed only: the volume bake and the stream bake. The fluid probe goes on shared/fire.js, not a port.

## Stage 4, 2026-12-14
- [x] Preload: every pass quad builds with compileAsync; a frame with a shader still building keeps the old canvas. The Sun shows in about 40 s, down from 60 to 100.
- [x] WebGL2 fallback checked: VY CMa's puffs draw on ?tsl&gl, no console errors.
- [x] Graphics controls: Settings > Detail sizes the TSL volume (shift) and the holes (High draws them full size).
- [x] TSL as the default (Tom, 2026-12-14: "tsl default"). ?legacy opens the GL renderer; ?fluid runs there.

## Summary of Changes

Star Chart renders on three 0.186.1 WebGPURenderer with TSL by default, WebGL2 as the fallback, ?legacy for the GL renderer. Shared parts: backend.ts, star kit, film-tsl, flare-tsl, volnoise-tsl. PR 163 merged 2026-12-14; the live page draws on WebGPU with no console errors. Optional bakes and the fluid probe: stimming-gdb1.
