# `probecam.ts`, `probecam-tsl.ts`

How this module works, in full. The index is `shared/AGENTS.md`; knobs with ranges are in `docs/reference/modules.md`.
The code wins: fix a line here in the commit that makes it false.

- Probe cameras (Tom, 2026-12-06): each filter makes the final image look as one space probe's camera sent it, named for the probe or its camera.
- `probecam.ts` holds the looks as data and `probeUniforms(look, knobs)`; `probecam-tsl.ts` draws them on WebGPURenderer: `makeProbeCam(TSL, GPU, renderer)`, the toy's frame into `input`, then `render(now, reduced)`.
- Passes: the frame on the camera's sensor; each 8 x 8 block's mean, for block compression only; each column's mean, for smear only; a copy of the last input, for colour lag only; the sensor to the screen.
- Noise and lost lines hold still; lost lines and Animate (a new draw per exposure) start off (Tom, 2026-12-06).
- Each look caps the frame rate at its camera's own (`fps`; Voyager 18): `due(now)` says when a new frame is due, `present()` shows the held one, and the toy skips its scene between.
- Twenty looks, in time order: Explorer 6, Luna 3, TIROS-1, Ranger, Lunar Orbiter, Mariner 4, ATS-3, Zond 7, Mariner 10, Pioneer IPP, Viking Orbiter, Voyager ISS, Vega TVS, Galileo SSI, NEAR MSI, MGS MOC, Cassini ISS, New Horizons LORRI, DSCOVR EPIC, JunoCam.
- Planetarium is the reference: Settings › Camera picks the look; `DEV_ROWS.probe`, `probeTone`, `probeFilm` and `probeFaults` hold every value of a look; `probeFlat(look)` fills them from a preset, per camera; `probeExport(look, knobs)` gives the tuned look as JSON for new defaults (Dev only).
- Wavelength filters, apart from the camera: `PROBE_BANDS` and `bandUniforms(band, knobs)` in `probecam.ts`; `makeBand(TSL, GPU)` in `probecam-tsl.ts` gives `node(colour)` for the toy's last pass and `set(numbers or null)`; `DEV_ROWS.probeBand` holds a band's values: three rows of weights, gain and curve per channel, saturation, tint.
- A single band has three equal rows; a composite has one band per channel.
- `probeui.js`: `probeRows(toy, onChange)` gives a toy's Settings rows (Camera, Filter), Dev rows and their per-camera and per-band store; Deep Field uses it, Planetarium keeps its own copy.
- Plan: `docs/plans/probe-optics.md`.
- No GLSL twin.
- Its `shaderbench/` card is Spacecraft camera.
- Fronts: `probecam-fx.ts`, one for each Dev group, and `PROBECAM_FX` for the card.
