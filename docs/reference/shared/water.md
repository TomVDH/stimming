# `water.js`, `precip.js`, `sky.js`, `flare.js`, `glow.js`, `grade.js`, `output.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Shared effects used by Shader bench and toys.
- `water.js` has the water-surface functions; `precip.js` draws rain/snow on the image; `sky.js` shades the sky and provides its palette.
- Glow's front is `GLOW_FX` (`glow-fx.ts`).
