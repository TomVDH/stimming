# Probe optics: space probe camera filters

Status: twenty built in Planetarium (Settings › Camera; Dev › Probe camera steps the cameras and keeps each one's tuning), waiting for Tom's live look per camera · Bean: `stimming-z2kc` · Epic: `stimming-f492`

Tom, 2026-12-06: "we want video filtres that are baesd on the optical insturmets carried by the great probes of the last 50-60 years -- poneer 11 -voyager 1 - cassine, galileo etc -- even the very early ones".
Then: "I am talking about the tv tube cameras -- or the ones tha tcarried fil and had it developed aboard -- soviet probes tec".
Then: "no name them after the probe or the imaging equipment -- the CCDs are in".

One shared module of video filters for the space band: Star Chart (raw WebGL2), Planetarium and Deep Field (three.js on `WebGPURenderer`).
Each filter makes the toy's picture look as it came back from one probe camera.
Scope: every era. Film developed on board, TV tubes (vidicons), the spin-scan photometer, and CCDs.
Each filter carries the name of its probe or its camera (Tom, 2026-12-06).

## 1. The cameras

Facts from public sources (Section 6). "Unconfirmed" means no source confirmed the number.

### Film, developed on board, scanned, sent by radio

| Probe, year | Camera | Frame | Colour | Marks | What the pictures show |
|---|---|---|---|---|---|
| Luna 3, 1959 (USSR) | Yenisey-2: two lenses on 35 mm film; developed, fixed and dried on board; a flying-spot scanner read it | About 1000 lines, analogue FM, slow scan far out | None | Unconfirmed | Soft, grainy, heavy analogue noise and streaks, little tonal range |
| Zond 3, 1965 (USSR) | Film camera, developed on board, scanned | 28 frames; line count unconfirmed | None | Unconfirmed | The far side, cleaner than Luna 3 |
| Luna 12, 1966 (USSR) | Photo-TV system; film developed on board in one source | 1100 lines | None | Unconfirmed | Close views of the surface |
| Lunar Orbiter 1 to 5, 1966-67 (USA) | 70 mm film, Bimat developed on board; a light spot read it in bands | Over 26 framelets a medium frame, 86 a high one | None | Reseau crosses, fiducials, a 9-step grey bar, sync dashes on the film edge | "Venetian blind" stripes at framelet seams, water marks, saturation, missing bands |
| Mars 2 and 3, 1971 (USSR) | Two photo-TV cameras on 25.4 mm film: 52 mm wide with colour filters, 350 mm with an orange filter | About 1000 x 1000 by facsimile scan; 12 frames a cycle | Filters on the wide camera | Unconfirmed | Mostly dust storm; few pictures |
| Mars 4 and 5, 1974 (USSR) | Photo-TV cameras, 50 mm and 350 mm, "on-board photo processing" | Unconfirmed | Colour filters, orange filter | Unconfirmed | About 60 pictures from Mars 5 over nine days |

### TV tubes: vidicons and slow-scan TV

| Probe, year | Camera | Frame | Bits | Colour | Marks | What breaks it |
|---|---|---|---|---|---|---|
| Ranger 7 to 9, 1964-65 (USA) | Six slow-scan vidicons | F: 1150 lines; P: 300 lines | Analogue | None | Unconfirmed | Visible TV raster; the last frame ends in receiver noise at impact |
| Mariner 4, 1965 (USA) | Slow-scan vidicon | 200 x 200 | 6 (64 levels) | Red and green frames, never combined | None found | Very low contrast; a stretch posterises it; about 6 h a picture |
| Surveyor 1 to 7, 1966-68 (USA) | Vidicon behind a moving mirror | 600 or 200 lines | Analogue | Red, green, blue frames | Reseau present, count unconfirmed | TV raster, mosaics of many frames |
| Mariner 6 and 7, 1969 (USA) | Vidicons, wide and narrow | 945 x 704 | 8 | R, G, B on the wide camera | Unconfirmed | Each frame sent as analogue and digital copies |
| Lunokhod 1 and 2, 1970-73 (USSR) | Slow-scan TV cameras | One frame every 3.2 to 21.1 s | Analogue | None | None | Frames arrive slowly while the rover drives |
| Mariner 9, 1971 (USA) | Selenium-sulfur vidicons | 832 x 700, non-square pixels | 9, 6 or 8 (sources differ) | 8-slot wheel, 3 polarisers | Reseau present, count unconfirmed | Residual ghosts of bright areas for up to 3 frames |
| Mariner 10, 1973-75 (USA) | Vidicons | 832 x 700 | 8 | UV, blue, orange; Venus in false colour from UV | Unconfirmed | Real-time frames: bit errors up to 1 in 14 (salt and pepper) |
| Viking orbiters, 1976 (USA) | Selenium vidicons | 1182 x 1056 | 7 | Violet, green, red | Reseau dots, count unconfirmed | Black masked strips at both edges |
| Voyager 1 and 2, 1977-89 (USA) | Selenium-sulfur vidicons, 48 s a frame | 800 x 800 | 8 | No red filter: orange, green, violet or blue | 202 reseau dots, 23 rows, dense at the margins, an empty centre, one odd mark | Radial shading, barrel distortion, residual image, zero-filled lines, blemishes |

### Spin scan

| Probe, year | Camera | Frame | Bits | Colour | Marks | What breaks it |
|---|---|---|---|---|---|---|
| Pioneer 10 and 11 IPP, 1973-74 (USA) | One point detector, spin scan: one line per 12.5 s roll | Lines built over hours | 6 | Red and blue only; a made-up green | None | Curved, rubber-sheet geometry; lines overlap or gap; gain bands; ripple in red; lost lines |

### CCDs

| Probe, year | Camera | Frame | Bits | Colour | Marks | What breaks it |
|---|---|---|---|---|---|---|
| Galileo SSI, 1995-2003 (USA) | CCD | 800 x 800 | 8 | Violet, green, red; methane bands for false colour | None | 8 x 8 ICT block compression at 5 to 15:1 after the antenna failed; radiation dots and streaks |
| Cassini ISS, 2004-17 (USA, Europe) | CCD | 1024 x 1024 | 12, sent as 8 through a square-root table | 24 filters: RGB, UV, methane bands, polarisers | None | 2 Hz horizontal banding, cosmic-ray specks, hot pixels, dust rings, zero-filled line segments |
| New Horizons LORRI, 2006- (USA) | CCD | 1024 x 1024 | 12 | Panchromatic; colour from a second camera laid over it | None | Cosmic-ray specks, frame-transfer smear, lossy blocks first |
| Juno JunoCam, 2016- (USA) | CCD with filter strips, pushframe on a 2 rpm spin | Framelets 1648 x 128 | 12, sent as 8 | Blue, green, red and methane strips | None | Seams between strips, colour fringes at strip edges, wide warp |

### Kept out

Luna 9, Luna 13, the Venera landers and the Viking landers used photometer line scanners for surface panoramas. They bend a flat scene, not a sky.

## 2. The filters

Ten filters, one per probe camera, across every era. Each is built and judged one at a time.

| # | Name | Kind | The look in one line |
|---|---|---|---|
| 1 | Luna 3 | Film, developed on board | Soft grey film, coarse grain, a flying-spot scan with analogue noise and streaks, little tonal range |
| 2 | Lunar Orbiter | Film, developed on board | Fine film cut into scanned strips: "venetian blind" stripes, water marks, a grey bar and sync dashes on the edge, reseau crosses |
| 3 | Ranger | TV tube | A visible TV raster, analogue grey, a frame now and then that breaks up into receiver noise |
| 4 | Mariner 4 | TV tube | 200 lines, 64 greys, flat contrast stretched into steps; frames arrive line by line |
| 5 | Mariner 10 | TV tube | 8-bit frames sown with salt-and-pepper bit errors; orange and UV false colour |
| 6 | Pioneer IPP | Spin scan | Red and blue with a made-up green; lines bend and pull; gain bands, lost lines, 64 levels |
| 7 | Voyager ISS | TV tube | 800 lines, 8 bits, the reseau dot grid, radial shading, residual ghosts, orange-green-violet colour a little out of register |
| 8 | Galileo SSI | CCD | 8 x 8 compression blocks that eat fine detail, radiation dots and streaks; methane false colour as an option |
| 9 | Cassini ISS | CCD | 1024 lines, deep blacks through the square-root table, faint horizontal banding, cosmic-ray specks, hot pixels, a dust ring |
| 10 | JunoCam | CCD, pushframe | The frame built from colour strips with seams and fringes at the strip edges, wide warp, strong colour |

Ten more (Tom, 2026-12-06: "can we get more probe cameras pls -- consult gemini for photos"). Gemini, through agy with web search, read each camera's photos and gave the look and its sources (Section 6).

| # | Name | Kind | The look in one line |
|---|---|---|---|
| 11 | Explorer 6 | Spin scan, 1959 | The first picture of Earth: 56 fat, soft scan lines, almost no detail |
| 12 | TIROS-1 | TV tube, 1960 | A kinescope print: round dark corners, a centre cross and corner fiducials, barrel bend |
| 13 | ATS-3 | Spin scan, colour, 1967 | The first colour Earth disc: 1024 lines, each line's colour gain its own |
| 14 | Zond 7 | Colour film, 1969 | Soviet colour film: a grain per dye layer, a soft halo, water marks and dust |
| 15 | Viking Orbiter | TV tube, 1976 | 7 bits, a square dot grid of reseau marks, a slow residual ghost |
| 16 | Vega TVS | CCD, 1986 | An early Soviet CCD: amp glow in one corner, column stripes, readout smear, hot pixels |
| 17 | NEAR MSI | CCD, 1996 | Tall rectangular pixels, a wide halo of scatter, a square-root table |
| 18 | MGS MOC | Pushbroom, 1999 | Red and blue with a made-up green, column stripes, 8 x 8 blocks |
| 19 | New Horizons LORRI | CCD, 2006 | Clean 12-bit grey, readout smear down the columns, a dark tail after bright edges |
| 20 | DSCOVR EPIC | CCD, 2015 | Colour frames taken one after another: moving things fringe in colour |

New parts for these: pixel shape, blur, halo, colour lag, amp glow, a round mask, grain and line gain per colour, readout smear, an edge tail, and two new mark kinds (a dot grid, TIROS fiducials).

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
  C --> D[Response: film or tube curve, shading, bits]
  D --> E[Defects: grain, scan noise, raster, stripes, lost lines, bit errors, ghosts]
  E --> F[Show at screen size: pixel or line shape, marks, edge strip]
```

1. **Fit.** The camera's frame sits on the view: Fill (it covers the view) or Frame (a square frame in black). Warp: barrel distortion for the tubes, curved lines for the spin scan, strip offsets for JunoCam.
2. **Sense.** One pass draws the frame into a target at the camera's size (200 to 1648 pixels across), averaging the area of each cell, so no shimmer. Each channel takes the look's filter band as RGB weights (orange is about three parts red, one part green). Colour build: grey, a three-band composite with an offset per channel, or two bands and a made-up green (Pioneer).
3. **Response.** Film: a soft toe and shoulder, low contrast, grain clumped by density. Tube: radial shading, gain and offset. CCD: a clean linear response, then the square-root table where the probe used one. Digital frames then quantise to 2 to the bits levels; analogue frames do not.
4. **Defects.** At sensor size, seeded per exposure:
   - Film: grain, dust and water marks, framelet seams with a tone step at each seam.
   - Flying-spot and analogue scans: line noise that runs along the scan, streaks, a jitter of the line start.
   - Tubes: the raster, coherent noise, residual ghosts of bright areas (one history target), zero-filled lines.
   - Spin scan: gain bands, lines that overlap or gap, ripple in one channel.
   - CCDs: cosmic-ray dots and streaks, hot pixels, horizontal banding, dust rings, zero-filled line segments, framelet seams.
   - Digital links: salt-and-pepper bit errors. Galileo: a real 8 x 8 DCT in four small separable passes at sensor size, Galileo only.
5. **Show.** The sensor target scales to the screen: square pixels for digital frames, scan lines with a soft spot for analogue ones. The reseau dots (Voyager's 202 marks at their true layout), the crosses, or the film edge data draw at sensor coordinates. No text, no logos.

### Time, motion, flashes

- Tom, 2026-12-06: "the aniamted lines and glitches are not really the thing here -- put them behidn a slider". Lost lines start at 0 and noise holds still. Dev › Animate gives noise, errors and lost lines a new seed once per exposure, every 0.5 to 2 s by look, never every frame.
- No whole-frame flicker: the frame's mean light holds between exposures. Raster's break-up frame covers a band, never the whole frame, and comes no more than once in 10 s.
- Readout: Live (default; every toy frame through the filter) or Scan (a new frame wipes down over the last one, line by line, as the slow-scan cameras sent theirs). Scan keeps one history target.
- The module runs no loop of its own. It runs inside the toy's render, so an idle toy does no work for it.
- Frame rate (Tom, 2026-12-06: "the filters wil lalso cap at a certain fps for more low tech look"): each look has its own (`fps`; Voyager 18). Between the camera's frames the toy skips its scene and shows the held frame. Dev › Frame rate overrides it.
- Reduced motion: Live only, the seed holds still, no break-up frames.
- The module never blurs over broken light, so `flashguard` is not needed; a toy's own bloom keeps its guard.

### Cost

Two passes, plus one history target for ghosts and Scan; Galileo adds four small DCT passes. The sensor pass is at most 1648 pixels across. Target: under 1 ms a frame on a laptop. The look sets the sensor size, so the slow-frame step does not change it.

### Dev rows and FX lab

- `DEV_ROWS.probe`, group Probe camera: Look (0 to 9), Mix (clean to full), Lines, Bits, Grain, Scan noise, Raster, Stripes, Lost lines, Bit errors, Ghost, Hits, Bands, Blocks, Marks, Register (channel offset), Warp, Exposure time, Frame (Fill or Frame), Readout (Live or Scan). Each look's own values are the defaults; a row overrides.
- `shaderbench/` card Probe camera: a procedural test scene (a lit moon, a banded planet, stars; no downloads), the look picker and the knobs. Its check draws one frame through the GLSL path (raw WebGL2) and the TSL path (WebGPU, as `firebench.js` does) side by side, with the difference readout: 1/255 on a few pixels at most.
- `tools/stackaudit.mjs` `FX` list gets `probecam.js`.

### Where it plugs in

| Toy | How |
|---|---|
| Star Chart | `FINAL` draws into a target while a filter is on; `probeGl` draws it to the screen. |
| Planetarium | The output node of `src/view/post.ts` renders to a texture while a filter is on; `probeNode` draws it to the screen. The exact three.js call is checked at build time. |
| Deep Field | The same, after `finalNode` in `src/post.ts`. |

The camera is a player's setting (Tom, 2026-12-06: "the space probe camera fitlers shoudl be in user settings"): Settings › Camera. Its tuning rows stay in Dev, for Tom and the builders only (Tom, 2026-12-06: "we will not expose these settins t ot he users"). Dev › Probe camera › Export copies and saves the tuned look as JSON; paste it into `PROBE_LOOKS` as the new defaults.

## 4. Build order (after Tom's yes)

Tom, 2026-12-06: Voyager first, in Planetarium.

1. `shared/probecam.ts` and `probecam-tsl.ts` with the Fit, Sense, Response and Show stages and Voyager ISS. Done.
2. Planetarium's Settings › Camera and its Dev rows (Probe camera). Done. Tom judges Voyager live.
3. The GLSL twin, the FX lab card and its parity check, when Star Chart adopts it.
4. The next filter, one at a time, each judged live.
5. The other two toys adopt it, each in its own chat.

## 5. Open questions for Tom

1. Which filter first?
2. Which toy first? Planetarium fits best: the Moon, Mars, Jupiter and Saturn are what these cameras saw. Star Chart has three chats at work now.
3. Fill the view, or a square frame in black?

## 6. Sources

| Camera | Sources |
|---|---|
| Luna 3 | <https://en.wikipedia.org/wiki/Luna_3> · <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/lu3_phc6.html> |
| Zond 3 | <https://en.wikipedia.org/wiki/Zond_3> · <https://www.drewexmachina.com/2025/07/18/the-soviet-zond-3-lunar-flyby-revealing-the-rest-of-the-far-side/> |
| Luna 12 | <https://en.wikipedia.org/wiki/Luna_12> · <https://solarviews.com/eng/luna12.htm> |
| Lunar Orbiter | <https://solarviews.com/eng/orbiter1.htm> · <https://en.wikipedia.org/wiki/Lunar_Orbiter_program> · <https://pds-geosciences.wustl.edu/geocopy/imaging/lunar_orbiter/LO5_0001/extras/document/LO_Dig_Film_Archive_Figures.pdf> |
| Mars 2 and 3 | <https://en.wikipedia.org/wiki/Mars_3> · <https://www.jpl.nasa.gov/news/nasas-legacy-of-mars-exploration/> · Cambridge, photometric data from Mars 3: <https://www.cambridge.org/core/services/aop-cambridge-core/content/view/5FFFA49927E926CAB17AC900FF8BD11E/S007418090002550Xa.pdf/photometric-data-from-some-photographs-of-mars-obtained-with-the-automatic-interplanetary-station-mars-3.pdf> |
| Mars 4 and 5 | <https://en.wikipedia.org/wiki/Mars_5> · <https://heasarc.gsfc.nasa.gov/docs/heasarc/missions/mars45.html> |
| Ranger | <https://nssdc.gsfc.nasa.gov/planetary/lunar/ranger.txt> · <https://en.wikipedia.org/wiki/Ranger_7> · <https://ntrs.nasa.gov/api/citations/19650012561/downloads/19650012561.pdf> |
| Mariner 4 | <https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1964-077A-01> · <https://en.wikipedia.org/wiki/Mariner_4> · <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/m04_18e.html> |
| Surveyor | <https://www.airandspace.si.edu/collection-objects/camera-television-surveyor/nasm_A19761264000> |
| Mariner 6 and 7 | <https://en.wikipedia.org/wiki/Mariner_6_and_7> · <https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1969-014A-01> |
| Lunokhod | <https://en.wikipedia.org/wiki/Lunokhod_programme> · <https://ntrs.nasa.gov/api/citations/19720003193/downloads/19720003193.pdf> |
| Mariner 9 | <https://en.wikipedia.org/wiki/Mariner_9> · <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/m09_mtvs4297_47.html> · <https://nasa-ammos.github.io/VICAR-DOCS/vicar/dev/html/vichelp/resloc.html> |
| Mariner 10 | <https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1973-085A-01> · <https://en.wikipedia.org/wiki/Mariner_10> · <https://ipnpr.jpl.nasa.gov/progress_report/42-24/24S.html> |
| Viking orbiters | <https://nssdc.gsfc.nasa.gov/nmc/experiment/display.action?id=1975-075A-01> · <https://astrogeology.usgs.gov/docs/concepts/missions/vik/viking-orbiter-data> |
| Voyager | <https://pds-rings.seti.org/voyager/iss/inst_cat_wa2.html> · <https://nasa-ammos.github.io/VICAR-DOCS/vicar/dev/html/vichelp/resloc.html> · <https://ntrs.nasa.gov/citations/19880046413> |
| Galileo | <https://nssdc.gsfc.nasa.gov/planetary/lunar/lunargal.html> · <https://ntrs.nasa.gov/citations/19950004591> · <https://ipnpr.jpl.nasa.gov/progress_report/42-116/116k.html> |
| Cassini | <https://pds-rings.seti.org/pds4/bundles/cassini_iss/cassini_iss_cruise/document/iss-na-camera-description.txt> · <https://pds-imaging.jpl.nasa.gov/documentation/iss_data_user_guide_180916.pdf> |
| New Horizons | <https://pdssbn.astro.umd.edu/holdings/nh-x-lorri-2-launch-v1.1/document/lorri_ssr.asc> |
| JunoCam | <https://planetarydata.jpl.nasa.gov/img/data/juno/JNOJNC_0024/DOCUMENT/JUNO_JNC_EDR_RDR_DPSIS.HTM> · <https://www.missionjuno.swri.edu/junocam/processing> |
| Pioneer, Luna 9 | NASA SP-349: <https://pds-ppi.igpp.ucla.edu/data/pioneer10-mission/document-mission/pioneer-20190002224.pdf> · <https://en.wikipedia.org/wiki/Luna_9> |
| Explorer 6 | <https://commons.wikimedia.org/wiki/File:First_satellite_photo_-_Explorer_VI.jpg> · <https://commons.wikimedia.org/wiki/File:Explanatory_Image_of_the_First_Explorer_VI_Picture_of_Earth_-_GPN-2002-000201.jpg> |
| TIROS-1 | <https://commons.wikimedia.org/wiki/File:TIROS-1-Earth.png> · <https://commons.wikimedia.org/wiki/File:TIROS-1_satellite_image_1_April_1960.png> |
| ATS-3 | <http://library.ssec.wisc.edu/spinscan/images/1024cc/ATSIII_10NOV67_153107.jpg> · <https://digital.library.wisc.edu/1711.dl/ATSimg> |
| Zond 7 | <https://www.planetary.org/space-images/zond-7-image-of-earth> · <https://www.planetary.org/space-images/earthset-from-zond-7> · <http://mentallandscape.com/C_Zond.htm> |
| Viking Orbiter (photos) | <https://photojournal.jpl.nasa.gov/catalog/PIA01141> · <https://photojournal.jpl.nasa.gov/catalog/PIA00407> |
| Vega TVS | <https://nssdc.gsfc.nasa.gov/planetary/image/veg1_t9140.gif> · <https://commons.wikimedia.org/wiki/File:1PHalley-Vega2Flyby.png> |
| NEAR MSI | <https://photojournal.jpl.nasa.gov/catalog/PIA02901> · <https://photojournal.jpl.nasa.gov/catalog/PIA02923> |
| MGS MOC | <https://photojournal.jpl.nasa.gov/catalog/PIA02653> · <https://photojournal.jpl.nasa.gov/catalog/PIA03467> |
| New Horizons LORRI (photos) | <https://photojournal.jpl.nasa.gov/catalog/PIA09248> · <https://photojournal.jpl.nasa.gov/catalog/PIA19947> |
| DSCOVR EPIC | <https://commons.wikimedia.org/wiki/File:Earth-DSCOVR-20150706.png> · <https://epic.gsfc.nasa.gov/galleries/2016/lunar_transit> |

Deep Field adopted the cameras and filters (Tom, 2026-12-06: 'yes'): its final pass in `deepfield/src/post.ts`, its rows from `shared/probeui.js`.

## 7. Wavelength filters

Tom, 2026-12-06: "can we also get a wavelenght filter for all commonly imaged wavelengths as well -- serate control".

A band filter is its own pick (Settings › Filter), apart from the camera. It sits in front of the camera, as a filter wheel does, and works with the camera off.
The toy's frame holds three broad bins (red near 610, green 545, blue 465 nm). A band weighs them in linear light, so each band is an estimate, not a spectrum.
The frame shows grey, as a probe sent it. Dev › Probe filter › Tint gives the band's own colour.

| Band | Weights R, G, B | Gain | Curve | Who imaged in it |
|---|---|---|---|---|
| Clear | 0.21, 0.72, 0.07 | 1 | 1 | LORRI, every clear filter |
| UV 350 nm | 0, 0.15, 0.85 | 1.1 | 1.5 | Mariner 10 and Pioneer Venus: Venus's cloud markings |
| Violet 410 nm | 0, 0.05, 0.95 | 1 | 1.15 | Voyager, Galileo, Viking |
| Blue 450 nm | 0, 0.1, 0.9 | 1 | 1 | Voyager, Cassini, JunoCam |
| Green 550 nm | 0.1, 0.85, 0.05 | 1 | 1 | Nearly every colour camera |
| Sodium D 589 nm | 0.6, 0.4, 0 | 1.05 | 1 | Io's sodium cloud, Mercury's tail (ground and space telescopes) |
| Orange 615 nm | 0.75, 0.25, 0 | 1 | 1 | Voyager, Mariner 10 |
| Red 650 nm | 1, 0, 0 | 1 | 1 | Galileo, Cassini, JunoCam, Pioneer |
| H-alpha 656 nm | 1.05, -0.1, 0.05 | 1 | 1.25 | Cassini, solar telescopes |
| Methane 619 nm | 0.85, 0.15, 0 | 0.9 | 1.25 | Cassini MT1: weak band |
| Methane 727 nm | 0.95, 0.05, 0 | 0.75 | 1.6 | Cassini MT2, Galileo |
| Methane 889 nm | 1.1, -0.1, 0 | 0.5 | 2.4 | Cassini MT3, Galileo, JunoCam: high haze only |
| Near IR 750 to 1000 nm | 0.9, 0.5, -0.4 | 1 | 1 | Cassini CB3 at 938 nm through Titan's haze; plants shine, water goes black |

Curve above 1 darkens mid tones: a methane band keeps only high cloud. UV and violet take no weight below 0: that blacked out warm worlds (checked on Venus).

Tom, 2026-12-07: "lets do single band and composits pls".

A composite puts a band in each output channel: three rows of weights, then a gain and a curve per channel, then Saturation. A single band is three equal rows, so it stays grey.

| Composite | Red, green, blue out | Gain | Curve | Sat | Who made it |
|---|---|---|---|---|---|
| Colour infrared | Near IR, red, green | 1 | 1 | 1.1 | Landsat, aerial survey film: plants go red, water black |
| Methane composite | Red, methane 727, methane 889 | 1, 0.85, 0.7 | 1, 1.6, 2.4 | 1.2 | Galileo, Cassini, JunoCam: Jupiter's high haze in white and pink |
| Hubble palette | S II stand-in, H-alpha, O III stand-in | 0.85, 1, 1.25 | 1.3, 1, 1 | 1.3 | Hubble's nebula images (Pillars of Creation) |
| Enhanced colour | Red, green, blue | 1.15 | 1.15 | 1.9 | Voyager, Cassini and JunoCam releases |
| UV false colour | Orange and UV, UV, UV | 1.1 | 1.5 | 1 | Pioneer Venus and Akatsuki: Venus's clouds in blue and tan |

The frame holds no S II or O III line, so the Hubble palette weighs the red and the blue-green bins.
Dev › Probe filter holds the three rows (Red from R, G, B; Green from; Blue from), Gain and Curve per channel, Saturation and Tint.
Tom, 2026-12-07: "Yes, build them": the disc bands.

A disc band reads a mask from the toy: 1 on a globe, 0 in space. Planetarium takes it from the scene's depth; Deep Field gives none, so a disc band shows plain there.
On the disc, Flat reads the colour, not the light: (min + 0.001) / (max + 0.001) of the frame's linear colour, so white cloud is near 1 and blue sea near 0, lit side only. Invert turns it over. Disc glow is a floor, on the night side too.
Off the disc: Space, plus Halo. The halo marches 12 rays of 6 steps to twice its reach, each step weighed exp(-r / reach); interleaved gradient noise turns the rays per pixel, so it shows no rings.

| Disc band | Weights | Gain | Curve | Glow | Space | Halo, reach | Flat | Invert | Who imaged in it |
|---|---|---|---|---|---|---|---|---|---|
| Lyman-alpha 121.6 nm | Luminance | 0.6 | 0.6 | 0.1 | 0.02 | 0.9, 0.18 | 0 | 0 | Apollo 16's far-UV camera: Earth's hydrogen corona; MAVEN at Mars |
| Thermal IR 10 µm | Luminance | 1 | 3 | 0.08 | 0 | 0 | 0.85 | 0 | Weather satellites: cold cloud tops white, sea and land grey |
| 5 µm hot spots | Luminance | 1.3 | 2 | 0.04 | 0 | 0 | 1 | 1 | Galileo NIMS, Juno JIRAM: heat through thin cloud on Jupiter |
| Radar 12.6 cm | Luminance | 1 | 1 | 0 | 0 | 0 | 0 | 0 | Magellan's radar at Venus |

The frame holds no heat, so the night side has no colour to read. While a flat band is on, Planetarium adds an ambient light at 0.15 times Flat, 5 % of the Sun's 3: the night side gets faint colour, the flat signal reads it, and no terminator shows (Tom, 2026-12-07: 'Yes, fix it').
Radar (Tom, 2026-12-07: 'Go for radar and thermal IR'): a world with a radar map shows it, day and night, and drops its clouds. Venus has one: Magellan's C3-MIDR mosaic (`planetarium/maps/venus-radar.webp`). Other worlds show their plain grey on the disc.

The Dev store keeps only edits: a row saves on an edit, and only the rows off the preset. A pick saves nothing, so a preset change reaches every row Tom did not move.

## 8. Next: each world's first image in its intro

Tom, 2026-12-06: "as part of every intro anim for every planet here -- we will emulate the first good image made of it with the probe that made it (or the msot famous one)".

A draft map, for Tom to pick from. Each row is a camera and a band the module has now.
Built: Venus (Tom, 2026-12-06: 'Venus, Mariner 10 UV'); the Moon, Luna 3 on film, no filter (Tom: 'Moon, Luna 3'). Planetarium's First light runs the glide in through the camera, holds, then dissolves into the live view (`planetarium/src/view/firstlight.ts`).

| World | First good image | Most famous | Camera and band |
|---|---|---|---|
| Moon | Luna 3, 1959: the far side | Lunar Orbiter, 1966: Earthrise over the Moon | Luna 3, no filter |
| Earth | Explorer 6, 1959 | ATS-3, 1967, the first colour disc; DSCOVR EPIC | Explorer 6, Clear |
| Venus | Mariner 10, 1974: the cloud markings in UV | The same | Mariner 10, UV 350 nm |
| Jupiter | Pioneer 10, 1973 | Voyager 1, 1979 | Pioneer IPP |
| Saturn | Pioneer 11, 1979 | Voyager 1, 1980; Cassini | Pioneer IPP |
| Uranus | Voyager 2, 1986 | The same | Voyager ISS |
| Titan | Voyager 1, 1980: an orange haze ball | Cassini, 2004, through the haze | Cassini ISS, Near IR |
| KELT-9b | No probe has seen it | None | None |

### Reference photos

| World | Photo |
|---|---|
| Venus | Mariner 10's first close-up, 5 Feb 1974, UV, colour-enhanced: <https://www.nasa.gov/image-article/mariner-10s-first-close-up-photo-of-venus/> |
| Venus | PIA23791, reprocessed in 2020 from orange and UV frames: <https://www.jpl.nasa.gov/images/pia23791-venus-from-mariner-10/> |
| Moon | Luna 3's first far-side frame, 7 Oct 1959, 03:30 UT, 63,500 km: <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/lu3_phc7.html> |
| Moon | Luna 3's wide view of the far side: <https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/lu3_phc6.html> |

