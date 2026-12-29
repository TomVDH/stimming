# `lens-fx.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Lens (stimming-8iij; Tom, 2026-12-19: "Build the Lens card"): everything the glass does, drawn by Film's stage on both backends.
- `LENS_FX` is the front.
- Flare type (`FLARE_NAMES`): Highlights flares every highlight, with traced ghosts; Key light flares only the lights the toy names, with traced ghosts; Spherical (`flFlare`) and Anamorphic (`flBuoy`) are `flare.js`'s two formulas at those lights; Moiré is Moire veils' flare: the spike source is woven mesh.
- Each part (spikes, streak, veiling glare, ghosting, spectral ring, frame wash) has one amount, and at 0 that part is off in every type; `parts` in the front lists each amount with its own settings.
- An amount of 1 looks as strong in each type.
- A toy names its lights with `film.setLight(light)`: one `LensLight` or a list of up to 4 (`at`, `k`, `col`, `r` for a disc, `len` and `turn` for a strip, `size`, and `look` for a flare of its own: any of `FLARE_KEYS`).
- Anamorphic glass widens the spikes and the traced ghosts.
- Paired with the Anamorphic model it supplies traced ghosts at `ghostOval` instead of the formula's four.
- Named lights use each path's rim and aperture cuts, dispersion and coating angles (`tools/lenstrace.mjs`).
- Also: ghost coating as a thin film (nm, spread, saturation), ghost size, spacing and dispersion, spikes (`SPIKE_NAMES`; a named light draws them from `starburst.ts`, a highlight as fitted blurs; woven mesh has a second layer with its own light, length, dispersion and order spacing), a spectral ring, the traced lens and its faults, diffusion and lens dirt (scale, radius, blur, contrast).
- `split` and `dirt` were Film's keys: `was` lets an old preset or saved value still load.
- All off by default; `lensOn()` tells whether the stage must load.
- The `shaderbench/` card is Lens.
