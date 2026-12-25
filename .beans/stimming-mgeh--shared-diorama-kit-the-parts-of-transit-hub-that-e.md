---
# stimming-mgeh
title: 'Shared diorama kit: the parts of Transit hub that every diorama needs'
status: in-progress
type: task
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
- [ ] Shader bench cards for the kit's effects (cutaway, block surfaces, block light). The Shader bench chat was asked on 2026-12-25 whether it wants a card each or one for the kit

## State, 2026-12-25

- `shared/diorama/` holds 35 files, about 3,000 lines. `transit/src/` went from 6,177 to about 3,830.
- Before and after: the same 13 block meshes, the same distance field, the same shader text but one line written another way, and the same pictures of the block by day and at night in rain. A crowd of 500 walks the same ways for 90 seconds.
- Fronts: Daylight, Block light, Cutaway, Block surfaces, People. The saved Dev values moved to the new names.
- Guide: `docs/guides/diorama.md`.

## Limits for Commercial–Broadway

- The trench lies askew. The walls that sink are square to the axes, so `cut.ts` needs one more kind of wall.
- The puddles' mirror knows one street level.
