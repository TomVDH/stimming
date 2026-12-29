# `film.ts`, `film-tsl.ts`, `film-gl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Film (Tom, 2026-12-07: "the film mode will be rewired altogether and will be made into a shared card for the shader lab"): the 30 fps frame cap, the frame blend and the shutter (a blur along each pixel's move) as one look, from Star Chart's Cinema (30 fps, blend 0.15, shutter 0.55).
- `film.ts` holds the maths and no renderer: `FILM`, `filmLook`, `filmClock(fps)` (the cap: `due(now)` keeps its phase, so the average is exact on any refresh rate; `filmDue` drifts and stays for old callers), `filmStale`, and the blur and blend helpers; `tests/film.test.mjs` checks them, and `filmNdcZ`.
- `film-gl.ts` draws it on raw WebGL2 (bean `stimming-9ria`), a drop-in filter for a raw or three.js WebGL2 toy: `const film = makeFilm(gl)` once; `film.render(now, motion)` once a frame, in the same task as the toy's own draw to the screen; `film.set(look)` turns it on and `film.set(null)` off.
- While `film.on`, the toy holds the cap: it draws only when `clock.due(now)` (`filmClock`), and a skipped frame leaves the canvas alone.
- Without `motion` it blends only.
- `motion` is `{ proj, projInv, view, world }` with an optional `depth` texture or `dist` (the view distance to the subject, such as an orbit target); with neither, pixels sit at the far plane.
- Object blur (stimming-82hg): `motion.speed` is a texture of screen motion, RG in UV per second, y up (`speedScale` multiplies it); Film smears each pixel along it over the frame time, by the shutter, centred on the pixel.
- The host draws each mover over its path.
- `{ speed }` alone needs no camera (Rain on glass, from `wetglass-sim.ts`).
- A three.js host calls `renderer.resetState()` after `render()`.
- The finish is in its show pass (Tom, 2026-12-13: Film is Star Chart's whole look): colour split, halation (a blurred luminance from the history's mips above a knee), lens dirt (baked once, lit only by `film.setLight({ at, k, col })`, default off), roll-off and grain (PCG3D and Box-Muller, one CSS pixel, 24 a second, still for reduced motion), values from `FINISH`; it never feeds the history.
- A toy's preset: `makeFilm(gl, { look, finish: { grain, split, hal, dirt, roll } })` and `film.setFinish()`, each a multiplier, 1 at Star Chart's look.
- `makeFilm(gl, { toy })` and `film.tune(look)` (Dev rows).
- Nine WebGL2 toys use it (Flare stack, Tarp wrap, Whiteout, Window seat, Railgun, Rain on glass, Sonder, S 4417 b, Parcel sorter).
- `tests/film-gl.test.mjs` checks it.
- `film-tsl.ts` draws it on WebGPURenderer: `makeFilm(TSL, GPU, renderer, { camera, depth })`, the toy's finished frame into `frame()`, then `render(now)`; the depth comes from the scene pass.
- Strict TypeScript in `film.ts` and `film-gl.ts`; the build writes each `.js`.
- A WebGPU toy calls `makeToyFilm(TSL, GPU, renderer, { toy, camera, depth, dist, look, finishIn, reduced })`, the one-call Film with `film-gl.ts`'s names (`on`, `set`, `tune`, `setFinish`, `setLight` with a disc's `r`, `fall` and `halOut`, `setHalation`, `reset`, `drawn`), so one Dev group and one presets entry serve both renderers: `renderer.setRenderTarget(film.frame(now))` (null while off), draw, then `film.render(now)`.
- With no depth node, `dist` gives the view distance.
- `finishIn: 'frame'` puts `film.finishNode()` in the toy's own frame and keeps the finish on with Film off (Planetarium, whose base look has it); the default adds the finish after the shutter, only while Film is on (Deep field).
- Star Chart uses `film-gl.ts` on its own context: its view goes in as flat matrices, its star as a disc light (`r`, `fall`, `halOut`) and a halation colour and knee (`setHalation`).
- With blend and shutter 0, `film-gl.ts` draws the finish straight from the frame.
- `tests/film-tsl.test.mjs` checks the one call.
- The finish (stimming-flmf): `FINISH` in `film.ts` and `makeFinish(TSL, GPU, renderer)` in `film-tsl.ts`, Star Chart's final pass as Planetarium ports it: colour split, halation, lens dirt (baked once), highlight roll-off and grain, each amount 1 at Star Chart's look and 0 off; `node(sample, bright, mid)` inside `Fn()`, `prepare(now, still)` each frame.
- The lens and the medium (stimming-mdz9) are off by default and change no pixel there.
- `film.setLens(LensLook)` takes the keys of `lens-fx.ts`.
- `film.setMedium(FilmMedium)` takes `body` (0 none, 1 film, 2 digital) and the settings of each.
- `makeFilm` and `makeToyFilm` take `lens` and `medium`.
- The first value that needs it (`filmRig`) loads one more stage with `import()`: a toy that leaves them off loads none of those files.
- The stage draws the finish too, and everything that needs the light before its tone curve.
- `FILM_FX` in `film.ts` is the front of the medium: every key, default, section and Dev row, for both backends.
- `filmValues()` and `filmRows()` in `film-dev.js` carry Lens's keys too.
- The `shaderbench/` card is Film.
