# `lenslights.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- A toy's lights that flare (stimming-k9ua).
- `const flares = lensLights(film, toy)`; each frame `flares.put(name, point, { camera, k, col, r, cover, size })` for each light, then `flares.done()`.
- It places the light, fades it at the frame edge, eases its cover, and gives Film the brightest four.
- The toy gives `cover` from its own scene.
- Each light's style and values: `FX_PRESETS[toy].flares[name]`.
- `makeFilm(gl, { glass: true })` and `makeToyFilm` with `glass` draw the flares with the Film look off too; `film.live` says if a frame draws.
- `wash` is a wide glow that lifts the whole frame, as in a big blast.
- Flare stack's pilot flame and blast are the first callers.
