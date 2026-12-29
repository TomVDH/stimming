# `stormsea.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Storm Passage's sea as a second sea engine, ported with its numbers: three CPU FFT wave bands (swell with a B-spline, chop, ripple), the rogue wave train, the camera-following polar clipmap, the surface and sky shaders, and its film grade per shader (no bloom or lens drops).
- The vessel, wake, lamps and lightning are out.
- It feeds `stormspray.ts` its own `Sea`.
- Textures `tex/sky.jpg`, `tex/foam.jpg`.
- The Shader bench Water card's Sea model row picks it.
