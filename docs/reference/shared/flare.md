# `flare.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- One flare module.
- `FLARE` is the flare (`flFlare`, `flBuoy`).
- `FLARE_LENS` adds `flLens()`: point, disc and strip lights, aperture-shaped ghosts, dispersion, coating, spikes, a cross-screen star, a cinema streak that narrows, breaks and ends (`flcStreak()`), streak echoes and oval ghosts; paste it after `FLARE`.
- `flcRing()` is a spectral ring.
- A pair of lamps is two calls.
- The Lens card's Spherical and Anamorphic models use the `flFlare()` and `flBuoy()` formulas; Anamorphic draws `flcStreak()` in place of `flLine()`.
- A toy with Film uses Lens through `lenslights.ts`; a toy without it pastes `FLARE`.
