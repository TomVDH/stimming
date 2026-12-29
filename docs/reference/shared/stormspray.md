# `stormspray.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Storm Passage's spray, copied verbatim: `Droplets`, `breakers()`, `crest()` and the spindrift shaders.
- Six marked changes: imports, World uniforms with the ship's lamps out of reach, `modelMatrix`, the tone map, `uLightK` (our light over its night light), and no bow wash or rain hits.
- `waterscape.ts` feeds it our sea in its swell band's layout and turns its frame so its breeze blows down our wind.
