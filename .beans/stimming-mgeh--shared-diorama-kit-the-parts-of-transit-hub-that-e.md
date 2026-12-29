---
# stimming-mgeh
title: 'Shared diorama kit: the parts of Transit hub that every diorama needs'
status: in-progress
type: task
tags:
    - toy:transit
created_at: 2026-12-25T12:26:28Z
updated_at: 2026-12-25T12:26:28Z
parent: stimming-vr8w
---

Tom, 2026-12-25: "Yes, build the kit". The question was: may I build the shared diorama kit now?

The code that a cut-open diorama needs moves out of `transit/` into `shared/diorama/`. Commercial–Broadway (`stimming-w4ls`) is the second user. Its own build still waits for Tom's word.

## Rules for each step

- One part at a time, with its own push.
- Transit hub gives the same frame before and after: the same geometry, the same shader text and the same pictures.
- The kit holds no size, name or place of Transit hub. The toy passes them.
- Each effect gets a front, and its rows stay in the toy's Dev sheet. WebGL2 only for now.

## Steps

- [x] 1. The distance field, the block parts and the curbs (`field.ts`, `parts.ts`, `curb.ts`)
- [x] 2. The cutaway: walls that sink, the fade to the dark
- [x] 3. The surfaces by tone
- [x] 4. The light: the field's shadow, the lamps, the soft light, the probes
- [x] 5. Traced shadow edges, figure shadows, what the vehicles mirror
- [x] 6. The puddle mirror and the rain
- [x] 7. The view, the input, the frame loop, the hour and the weather
- [x] 8. The walkers: routes and crowd
- [x] A guide with code, for the next diorama
- [x] Cards, one for each effect (Tom, 2026-12-25: "Bench cards first"): Cutaway, Block surfaces, Block light, Traced shadows, Puddle mirror, Block rain. They draw one small block, `shaderbench/blockbench.js`
- [x] Fronts for the three effects that had none: `shade-fx.ts`, `puddle-fx.ts`, `rain-fx.ts`. Their rows stand in Transit hub's Dev sheet
- [x] `node tools/benchuse.mjs`
- [x] Tom's look at the six cards (Tom, 2026-12-25: "Cards are good")
- [x] Puddle mirror is a card and a front of its own (Tom, 2026-12-25, in the Shader bench chat, which passed it on: "Own card")
- [x] The six cards may ship on WebGL2 only (Tom, 2026-12-25, in the Shader bench chat, which passed it on: "Fine for now"). The WebGPU half stays a debt, below
- [ ] The kit's `weather.ts` keeps its own wetness. The shared Weather driver gives `wet` now (`stimming-i5ra`): take it from there when Transit hub looks the same
- [ ] Debt: the kit's effects are WebGL2 only, and the standard says WebGPU first

## State, 2026-12-25

- `shared/diorama/` holds 35 files, about 3,000 lines. `transit/src/` went from 6,177 to about 3,830.
- Before and after: the same 13 block meshes, the same distance field, the same shader text but one line written another way, and the same pictures of the block by day and at night in rain. A crowd of 500 walks the same ways for 90 seconds.
- Fronts: Daylight, Block light, Cutaway, Block surfaces, People. The saved Dev values moved to the new names.
- Guide: `docs/guides/diorama.md`.

## Limits for Commercial–Broadway

- The trench lies askew. The walls that sink are square to the axes, so `cut.ts` needs one more kind of wall.
- The puddles' mirror knows one street level.

## What the Shader bench chat said, 2026-12-25

Its reading of the standard, not Tom's word.

- A front and a card for each effect, not one card for the kit. None of the kit is in its plans under another name.
- Extend the shared modules under the kit, never copy them. Checked: `skin.ts`, `probes.ts`, `puddle.ts` and `rain.ts` call `surfaces-gl.ts`, `water.js`, `wetground.ts`, `probegi.ts` and `precipfield.js`, and hold no copy of their maths.
- It asks where the puddles' mirror belongs: in Wet ground, or as a module that needs it. Now it stands in the kit and takes Wet ground's knobs. Open until its card is made.
