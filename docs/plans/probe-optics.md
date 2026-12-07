# Probe optics: space probe camera filters

Status: plan, waiting for Tom to pick the filters and the first toy · Bean: `stimming-z2kc` · Epic: `stimming-f492`

Tom, 2026-12-06: "we want video filtres that are baesd on the optical insturmets carried by the great probes of the last 50-60 years -- poneer 11 -voyager 1 - cassine, galileo etc -- even the very early ones".

One shared module of video filters for the space band: Star Chart (raw WebGL2), Planetarium and Deep Field (three.js on `WebGPURenderer`).
Each filter makes the toy's picture look as it came back from one probe camera.
Probe and mission names are facts in this doc. The filters carry plain names (hard rule 11).

## 1. The cameras

Facts from public sources (Section 6). "Unconfirmed" means no source confirmed the number.

| Probe, year | Sensor | Frame | Bits | Colour | Marks | What breaks it |
|---|---|---|---|---|---|---|
| Luna 3, 1959 | 35 mm film, developed on board, read by a flying-spot scanner | About 1000 lines | Analogue FM | None | Unconfirmed | Heavy analogue noise, streaks, little tonal range |
| Ranger 7 to 9, 1964-65 | Six slow-scan vidicons | F: 1150 lines; P: 300 lines | Analogue | None | Unconfirmed | Visible TV raster; the last frame ends in receiver noise |
| Lunar Orbiter 1 to 5, 1966-67 | 70 mm film, Bimat developed on board, read by a light spot in bands | MR: over 26 framelets; HR: 86 | Analogue | None | Reseau crosses, fiducials, a 9-step grey bar, sync dashes on the film edge | "Venetian blind" stripes at framelet seams, water marks, saturation, missing bands |
| Mariner 4, 1965 | Slow-scan vidicon | 200 x 200 | 6 (64 levels) | Red and green frames, never combined | None found | Very low contrast; a stretch posterises it; about 6 h a picture at 8⅓ bit/s |
| Mariner 6 and 7, 1969 | Vidicons, wide and narrow | 945 x 704 | 8 | R, G, B on the wide camera | Unconfirmed | Analogue and digital copies of each frame |
| Mariner 9, 1971 | Selenium-sulfur vidicons | 832 x 700, non-square pixels | 9, 6 or 8 (sources differ) | 8-slot wheel, 3 polarisers | Reseau present, count unconfirmed | Residual ghosts of bright areas for up to 3 frames |
| Mariner 10, 1973-75 | Vidicons | 832 x 700 | 8 | UV, blue, orange; Venus in false colour from UV | Unconfirmed | Real-time frames: bit errors up to 1 in 14 (salt and pepper) |
| Pioneer 10 and 11 IPP, 1973-74 | One point detector, spin scan: one line per 12.5 s roll | Lines built over hours | 6 | Red and blue only; a made-up green | None | Curved, rubber-sheet geometry; lines overlap or gap; gain bands; ripple in red; lost lines |
| Venera 9 and 10, 1975 | Line-scan panorama camera | 512 x 128 | 6 | None | None | Horizon at both ends of a long strip |
| Venera 13 and 14, 1982 | Line-scan panorama camera, tilted 50° down | 1024 x 252 | 9 | Clear plus R, G, B on part of the strip | Colour chart and lens cap in shot | Horizon curves up into both corners |
| Viking orbiters, 1976 | Selenium vidicons | 1182 x 1056 | 7 | Violet, green, red | Reseau dots, count unconfirmed | Black masked strips at both edges |
| Viking landers, 1976 | Facsimile: a nodding mirror, then an azimuth step | 512 lines, any width | 6 | R, G, B diodes, IR false colour | Grey and colour charts on the deck | The horizon waves as a sine from the lander's tilt |
| Voyager 1 and 2, 1977-89 | Selenium-sulfur vidicons, 48 s a frame | 800 x 800 | 8 | No red filter: orange, green, violet or blue | 202 reseau dots, 23 rows, dense at the margins, an empty centre, one odd mark | Radial shading, barrel distortion, residual image, zero-filled lines, blemishes |
| Galileo SSI, 1995-2003 | CCD | 800 x 800 | 8 | Violet, green, red; methane bands for false colour | None | 8 x 8 ICT block compression at 5 to 15:1 after the antenna failed; radiation dots and streaks |
| Cassini ISS, 2004-17 | CCD | 1024 x 1024 | 12, sent as 8 through a square-root table | 24 filters: RGB, UV, methane bands, polarisers | None | 2 Hz horizontal banding, cosmic-ray specks, hot pixels, dust rings, zero-filled line segments |
| New Horizons LORRI, 2006- | CCD | 1024 x 1024 | 12 | Panchromatic; colour from a second camera laid over it | None | Cosmic-ray specks, frame-transfer smear, lossy blocks first |
| Juno JunoCam, 2016- | CCD with filter strips, pushframe on a 2 rpm spin | Framelets 1648 x 128 | 12, sent as 8 | Blue, green, red and methane strips | None | Seams between strips, colour fringes at strip edges, wide warp |
| Contrast cases | Hubble WFPC2: four 800 x 800 CCDs in an L | Stair-step outline | | | | Apollo Hasselblad: a 5 x 5 grid of thin crosses on every frame |

## 2. The first set

Six filters, each with one strong look. Two more for Tom to weigh.

| # | Name | After | The look in one line |
|---|---|---|---|
| 1 | Film read | Luna 3, Lunar Orbiter | Soft analogue grey film, stripes at the framelet seams, a light film grain, an edge strip with a grey bar and sync dashes |
| 2 | Slow scan | Mariner 4 | 200 lines, 64 greys, flat contrast stretched into steps; frames arrive line by line |
| 3 | Spin scan | Pioneer 10 and 11 | Red and blue with a made-up green; lines bend and pull; gain bands, lost lines, 64 levels |
| 4 | Reseau | Voyager 1 and 2 | 800 lines, 8 bits, the reseau dot grid, radial shading, orange-green-violet colour with each channel a little out of register |
| 5 | Blocks | Galileo | Clean CCD, 8 x 8 compression blocks that eat fine detail, radiation dots and streaks; methane false colour as an option |
| 6 | Clean CCD | Cassini | 1024 lines, deep blacks through the square-root table, faint horizontal banding, cosmic-ray specks, hot pixels, a dust ring |
| 7 (option) | Strips | JunoCam | The frame built from colour strips with seams and fringes at the strip edges, wide warp, strong colour |
| 8 (option) | Stair-step | Hubble WFPC2 | Four chips in an L, one at a finer scale. Not a probe, but the Hubble Deep Field came from this camera |

Kept out of the first set: the ground panoramas (Venera, Viking landers) bend a flat scene, not a sky; Ranger's TV raster and Mariner 10's bit errors become knobs (raster, bit errors) on the six above.

## 3. The module

### Files

| File | What |
|---|---|
| `shared/probecam.ts` | The look table `PROBE_LOOKS`, `probeUniforms(look, knobs)`, the GLSL stages `PROBE_GLSL`, and `probeGl(gl, opts)`, the raw WebGL2 runner on `shared/gl.js`. It imports no three.js. |
| `shared/probecam-tsl.ts` | The same stages in TSL. `probeNode(tsl, webgpu, input, opts)` takes the namespaces as arguments, as `shared/fire.js` does. |

Both build to sibling `.js` files (`docs/standards/typescript.md`, Shared FX modules).
Both read one table through one `probeUniforms()`, so the two paths get the same numbers.
GLSL from a string does not run on `WebGPURenderer`, so each stage is written twice. The FX lab parity check keeps the twins the same.

### What it takes

The finished display frame of the toy, as a texture: a `sampler2D` in raw WebGL2, a texture node in TSL.
The filter imitates the camera that looks at the toy's picture, so it runs last, after the toy's own grade.
With the filter off the toy renders as today, at no cost.

### The stages

```mermaid
flowchart LR
  A[Toy frame] --> B[Fit: fill or square frame, warp]
  B --> C[Sense at sensor size: area average, band weights, colour build]
  C --> D[Response: shading, gain, curve, bits]
  D --> E[Defects: noise, hits, lost lines, bands, stripes, blocks]
  E --> F[Show at screen size: pixel shape, marks, edge strip]
```

1. **Fit.** The sensor's square sits on the view: Fill (the grid covers the view) or Frame (a square frame in black). Warp: barrel distortion, spin-scan curves, strip offsets.
2. **Sense.** One pass draws the frame into a target at sensor size (200 to 1024 lines), averaging the area of each cell, so no shimmer. Each channel takes the look's filter band as RGB weights (orange is about three parts red, one part green). Colour build: grey, a three-band composite with an offset per channel, or two bands and a made-up green.
3. **Response.** Shading (radial for the vidicons), gain and offset, the curve (linear or square root), then quantise to 2 to the bits levels.
4. **Defects.** At sensor size, seeded per exposure: coherent vidicon noise, film grain, CCD read noise, cosmic-ray dots and streaks, hot pixels, zero-filled line segments, salt-and-pepper bit errors, gain bands, framelet stripes. Blocks run a real 8 x 8 DCT in four small separable passes at sensor size, Blocks only.
5. **Show.** The sensor target scales to the screen with square pixels or a soft vidicon blur. The reseau dots (Voyager's 202 marks at their true layout), crosses or edge data draw at sensor coordinates. No text, no logos.

### Time, motion, flashes

- An exposure clock: noise, hits and lost lines take a new seed once per exposure, every 0.5 to 2 s by look, never every frame.
- No whole-frame flicker: the frame's mean light holds between exposures. The defects that move are small and change at 2 Hz or less.
- Readout: Live (default; every toy frame through the filter) or Scan (a new frame wipes down over the last one, line by line, as Mariner 4 and Pioneer sent theirs). Scan keeps one history target.
- The module runs no loop of its own. It runs inside the toy's render, so an idle toy does no work for it.
- Reduced motion: Live only, the seed holds still.
- The module never blurs over broken light, so `flashguard` is not needed; a toy's own bloom keeps its guard.

### Cost

Two passes at most (Blocks: six, all at sensor size). The sensor pass is at most 1024 x 1024. Target: under 1 ms a frame on a laptop. The look sets the sensor size, so the slow-frame step does not change it.

### Dev rows and FX lab

- `DEV_ROWS.probe`, group Probe camera: Look (0 to 7), Mix (clean to full), Lines, Bits, Noise, Hits, Lost lines, Bands, Blocks, Marks, Register (channel offset), Warp, Exposure time, Frame (Fill or Frame), Readout (Live or Scan). Each look's own values are the defaults; a row overrides.
- `fxlab/` card Probe camera: a procedural test scene (a banded planet, a moon, stars; no downloads), the look picker and the knobs. Its check draws one frame through the GLSL path (raw WebGL2) and the TSL path (WebGPU, as `firebench.js` does) side by side, with the difference readout: 1/255 on a few pixels at most.
- `tools/stackaudit.mjs` `FX` list gets `probecam.js`.

### Where it plugs in

| Toy | How |
|---|---|
| Star Chart | `FINAL` draws into a target while a filter is on; `probeGl` draws it to the screen. |
| Planetarium | The output node of `src/view/post.ts` renders to a texture while a filter is on; `probeNode` draws it to the screen. The exact three.js call is checked at build time. |
| Deep Field | The same, after `finalNode` in `src/post.ts`. |

A player control (a Settings chip) is visible: it waits for Tom's yes. First the filters live in Dev rows only.

## 4. Build order (after Tom's yes)

1. `shared/probecam.ts` and `probecam-tsl.ts` with the Fit, Sense, Response and Show stages and Tom's first filter.
2. The FX lab card and its parity check. The Dev rows.
3. The first toy (Tom picks). Tom judges the filter live.
4. The next filter, one at a time, each judged live.
5. The other two toys adopt it, each in its own chat.

## 5. Open questions for Tom

1. Which filters: the six, and options 7 and 8?
2. Which filter first?
3. Which toy first? Planetarium fits best: Jupiter and Saturn are what these cameras saw. Star Chart has three chats at work now.
4. Fill the view, or a square frame in black?

## 6. Sources

| Camera | Sources |
|---|---|
| Luna 3 | <https://en.wikipedia.org/wiki/Luna_3> · <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/lu3_phc6.html> |
| Ranger | <https://nssdc.gsfc.nasa.gov/planetary/lunar/ranger.txt> · <https://en.wikipedia.org/wiki/Ranger_7> · <https://ntrs.nasa.gov/api/citations/19650012561/downloads/19650012561.pdf> |
| Lunar Orbiter | <https://solarviews.com/eng/orbiter1.htm> · <https://en.wikipedia.org/wiki/Lunar_Orbiter_program> · <https://pds-geosciences.wustl.edu/geocopy/imaging/lunar_orbiter/LO5_0001/extras/document/LO_Dig_Film_Archive_Figures.pdf> |
| Mariner 4 | <https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1964-077A-01> · <https://en.wikipedia.org/wiki/Mariner_4> · <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/m04_18e.html> |
| Mariner 6 and 7 | <https://en.wikipedia.org/wiki/Mariner_6_and_7> · <https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1969-014A-01> |
| Mariner 9 | <https://en.wikipedia.org/wiki/Mariner_9> · <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/m09_mtvs4297_47.html> · <https://nasa-ammos.github.io/VICAR-DOCS/vicar/dev/html/vichelp/resloc.html> |
| Mariner 10 | <https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1973-085A-01> · <https://en.wikipedia.org/wiki/Mariner_10> · <https://ipnpr.jpl.nasa.gov/progress_report/42-24/24S.html> |
| Pioneer IPP | NASA SP-349, Pioneer Odyssey: <https://pds-ppi.igpp.ucla.edu/data/pioneer10-mission/document-mission/pioneer-20190002224.pdf> · <https://en.wikipedia.org/wiki/Pioneer_10> |
| Venera | <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/v13_vg261_262.html> · <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/v09_lander_raw.html> |
| Viking | <https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1975-075A-01> · <https://pds-geosciences.wustl.edu/viking/vl1_vl2-m-lcs-2-edr-v1/vl_0001/geom/geominfo.htm> · <https://solarviews.com/history/SP-425/ch32.htm> |
| Voyager | <https://pds-rings.seti.org/voyager/iss/inst_cat_wa2.html> · <https://nasa-ammos.github.io/VICAR-DOCS/vicar/dev/html/vichelp/resloc.html> · <https://ntrs.nasa.gov/citations/19880046413> |
| Galileo | <https://nssdc.gsfc.nasa.gov/planetary/lunar/lunargal.html> · <https://ntrs.nasa.gov/citations/19950004591> · <https://ipnpr.jpl.nasa.gov/progress_report/42-116/116k.html> |
| Cassini | <https://pds-rings.seti.org/pds4/bundles/cassini_iss/cassini_iss_cruise/document/iss-na-camera-description.txt> · <https://pds-imaging.jpl.nasa.gov/documentation/iss_data_user_guide_180916.pdf> |
| New Horizons | <https://pdssbn.astro.umd.edu/holdings/nh-x-lorri-2-launch-v1.1/document/lorri_ssr.asc> · <https://en.wikipedia.org/wiki/Ralph_(New_Horizons)> |
| JunoCam | <https://planetarydata.jpl.nasa.gov/img/data/juno/JNOJNC_0024/DOCUMENT/JUNO_JNC_EDR_RDR_DPSIS.HTM> · <https://www.missionjuno.swri.edu/junocam/processing> |
| WFPC2, Apollo | <https://www.stsci.edu/instruments/wfpc2/Wfpc2_dhb/wfpc2_ch1.html> · <https://www.nasa.gov/history/alsj/alsj-hass.html> |
