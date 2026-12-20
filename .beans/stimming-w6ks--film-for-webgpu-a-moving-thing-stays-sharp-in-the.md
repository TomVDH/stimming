---
# stimming-w6ks
title: 'Film for WebGPU: a moving thing stays sharp in the shutter blur (the was option)'
status: todo
type: task
created_at: 2026-12-20T13:01:04Z
updated_at: 2026-12-20T13:01:04Z
parent: stimming-njfm
---

Needs Tom's yes first: it changes shared/film-tsl.ts. The FX front session has no objection to the file change (2026-12-20).

## Why

The shutter blur in shared/film-tsl.ts comes from camera movement only. When the operator camera follows the airplane, the airplane smears with the sky. It must stay sharp while the sky streaks.

## The option

`was?: (uv, world) => world` in makeFilm() and makeToyFilm(): where the point of a pixel stood one frame ago.

## Ready on the scene side

- fxlab/scenes/albedo.ts has `was(p, at)`: far pixels take their true distance from the far target's alpha (km), and airplane pixels (within 24 m of the airplane's distance) move back by its step since the last drawn frame. A new flight counts as a cut
- fxlab/scenes/operate.ts already passes `was: lab.was` to makeToyFilm(), which ignores it today
- types.ts holds the type. None of this has run inside the film shader yet

## Conditions from the FX front session

- [ ] 1. Without `was` the node graph stays the same, not only the picture: branch in JavaScript, as opts.depth does. Sonder was promised no change for present users
- [ ] 2. It goes between `camWorld.mul(vec4(vp, 1))` and `prevView`, so the shutter and the rolling shutter (lean) both read it. It takes and returns a vec3 world point, and the type says so
- [ ] 3. WebGL2 stops the blur at a quarter of the frame; WebGPU has no cap. Add the same cap only when `was` is given. A cap for everyone waits for Tom
- [ ] 4. After a cut or reset(), `was` gives the same point back, or the first frame smears
- [ ] 5. WebGL2 moves things with a speed map (FilmSpeed in film-gl.ts). The header comment says `was` is the WebGPU way. Compare must not claim both backends match
- [ ] 6. A test that absent means off; run tests/film.test.mjs and tests/filmcam.test.mjs
- [ ] Tom's yes, then his look: Operator camera card, Airplane Overhead, zoom in on it, Camera 35 mm
