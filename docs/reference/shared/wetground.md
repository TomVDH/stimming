# `wetground.ts`, `wetground-fx.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Wet ground (`stimming-qciz`): WebGL2 `WET_GROUND` after `WATER`.
- `wdPool` gives the puddles, `wdSoak` darkens and smooths, `wdRipple` lays the rain rings, `wdMirror` blurs a mirror picture.
- TSL `wetSurface()` covers the film, puddles and ripples.
- The host supplies reflections.
- Front: `WETGROUND_FX`.
- Transit hub is the reference.
- Card: Wet ground.
