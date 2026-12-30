# `flashguard.js`, `flashguard-three.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The flash guard: `fgSafe()` turns NaN into 0 and clamps Inf and overflow to 60000, so a blur never spreads broken light into a black blot.
- `glow.js`'s bloom chain reads through it.
- A three.js toy imports `flashguard-three.js` before `UnrealBloomPass`; a toy with its own blur guards its scene write.
- `tests/flashguard.html` proves both paths.
- Frietkot is the first.
- Its `shaderbench/` card is Flash guard: broken pixels through a lab blur, the guard on or off.
- Front: `FLASHGUARD_FX`; it has no knobs.
