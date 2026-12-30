---
# stimming-fs8o
title: 'Dépanneur: control of the street, shop and sky light, and the window shadows'
status: completed
type: task
priority: normal
tags:
    - toy:depanneur
created_at: 2026-12-20T05:20:29Z
updated_at: 2026-12-28T23:19:08Z
parent: stimming-sayr
---

Tom, 2026-12-19: "can we have control over the lighting - street light ,, interior light -- sky light as well as how well the store front has gobo shwdoa"

## Checklist

- [x] One level each for the street lamps, the shop and the sky; the set, the fog and the flakes follow it
- [x] The windows cast their bars and posters onto the snow, with a strength and a softness
- [x] The same shadow in the fog and the flakes
- [x] Dev rows, group Light
- [x] Frame cost (10.5 ms, full storm, 1456 x 1255), WebGL2, phone size
- [x] Closed with Tom's sign-off, 2026-12-28: "Sign it off". Was: Tom's verdict

## Notes

- `src/light.ts` holds the levels, the panes and the beams. One beam per pane: front, side, door.
- `shared/gobo.js` is the shadow of leaves in raw WebGL2, so it does not fit shop windows. If a second toy wants window shadows, propose them as a shared effect.
- Tom tuned the rows live on 2026-12-19. His values are in his browser; Copy FX brings the module rows over, and the Light rows go into `LEVEL`.

## Summary of Changes

Built and live. Closed when Tom signed the toy off on 2026-12-28.
