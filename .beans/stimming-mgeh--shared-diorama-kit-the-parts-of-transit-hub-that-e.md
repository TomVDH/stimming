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
- [ ] 3. The surfaces by tone
- [ ] 4. The light: the field's shadow, the lamps, the soft light, the probes
- [ ] 5. Traced shadow edges, figure shadows, what the vehicles mirror
- [ ] 6. The puddle mirror and the rain
- [ ] 7. The view, the input, the frame loop, the hour and the weather
- [ ] 8. The walkers: routes and crowd
- [ ] A guide with code, for the next diorama
