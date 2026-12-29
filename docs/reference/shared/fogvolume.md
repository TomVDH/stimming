# `fogvolume.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Fog as a marched volume (GLSL, raw WebGL2 or a three.js `ShaderMaterial`), after Wind farm (stimming-fogv): the host pastes `FOG_VOLUME`, then defines `float fvSigma(vec3 p)` (the paste declares it first); `fvMarch()` (up to 16 steps, wider with distance, under a top), `fvLight()` (murk, sun glow, a flash lit from inside), `fvSea()` (Wind farm's base layer, banks and mist).
- `sky.js` `skHaze()` stays the cheap fade.
- Wind farm keeps its own copy until it adopts in its own chat.
- Its `shaderbench/` card is Fog, scene Night sea.
- Rushing fog (stimming-9n5m): `RUSH_FOG`, near fog that streams past the eye; the host defines `vec4 rfNoise(vec3 s)` (a tiling 3D noise: r soft value, g soft cells, b banks; `cloudnoise.js` `bakeNoise()` fills it), `float rfGust(float u)` (gust u metres downwind) and `vec3 rfLight(p, d, t, g, fine)` (the light), then pastes it; `rfMarch()` (even jittered steps to a near span, then an optional tail), `rfDens()` (puffs, ground drift, curtains, banks; a gust front thickens them).
- It declares its `uRf*` uniforms; `rushUniforms(v)` gives their values, `RUSH` the defaults (Whiteout's), Dev rows `rushfog`, per-toy values in `fx-presets.js`.
- Lifted from Whiteout and Window seat.
- Window seat uses it, in the outside pass and on the wing; Whiteout keeps its copy until it moves in its own chat.
- Its card is Fog.
- The fronts are in `fog-fx.ts`: `FOGBANKS_FX`, `RUSHFOG_FX`, `RUSHBODY_FX`, and `FOG_FX`, all of it.
