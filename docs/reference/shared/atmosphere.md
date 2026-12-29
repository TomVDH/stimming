# `atmosphere.js`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- The sky from the ground by physics, on `air.js`: Rayleigh, Mie and ozone, lit by the sun and by the moon at its phase; the two discs; a city-glow term; the same sky on the CPU for lights and exposure.
- `atmosphereFor(sun, moon)` gives the lights from two directions, for a toy on `daytime.js`'s clock.
- Paste `AIR` before `ATMOSPHERE`.
- `ATMOSPHERE_MULTI` with `{ multi: true }` is the same sky with every bounce (`airmulti.js`) on the fitted air (`AIR_FIT` in `air.js`, in place of `AIR`): gold sunsets, blue twilight and a darker day sky.
- A toy takes it only with Tom's yes and its levels set again.
- `tests/atmosphere.test.mjs` checks the CPU side.
- Tarp wrap is the test bed; Albedo uses it too.
