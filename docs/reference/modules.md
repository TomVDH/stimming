# Shader bench modules

Written by `node tools/benchdocs.mjs` from the fronts (`shared/*-fx.ts`), the cards (`shaderbench/cards.js`) and the systems. Do not edit by hand.
How to use a module, with code: `docs/reference/shader-bench.md`. Who uses it: `docs/reference/shader-use.md`.

## Systems

### Sky and weather

File: `shared/system-skyweather.ts`. Roots: `daytime.hour`, `weather.storm`, `weather.fog`.

| Module | Role in the system | Line to join it |
|---|---|---|
| daytime | driver | `import { dayClock } from '../shared/daytime.js';` `day: dayClock({ hour: 18.3 })` |
| weather | driver | `import { makeConditions } from '../shared/conditions.js';` `weather: makeConditions({ storm: 0.2, fog: 0 })` |
| clouddeck | module | `import { makeCloudDeckTSL } from '../shared/clouddeck-tsl.js';` `import { makeStormBase } from '../shared/stormbase-tsl.js';` `import { STORMBASE_FX } from '../shared/clouds-fx.js';` `import { fxValues } from '../shared/fxrows.js';` `// Optional storm base. The updraft centre and radius are in km.` `const stormBase = makeStormBase(TSL, { centre: [0, -4], radius: 1.8 });` `const deck = makeCloudDeckTSL(THREE, TSL, renderer, { sky, skyAt, stormBase });` `deck.set(fxValues(STORMBASE_FX, 'mytoy'));` `env.join({ clouddeck: deck });` |
| sea | module | `env.join({ sea });` |
| precip | module | `env.join({ precip: (now, dt) => { rain = move(dt, now.wind, pfRain(now.rain)); } });` |
| glass | module | `env.join({ glass: (now, dt) => { pane.step(dt, Math.hypot(now.wind.x, now.wind.z)); wet = now.paneRain; mist = now.paneMist; } });` |
| wetground | module | `env.join({ wetground: now => { uWet.value = now.wet; uRain.value = now.rain; uTime.value = now.time; } });` |
| fog | module | `env.join({ fog: (now, dt) => { sunDir = now.key; sunColour = now.keyColour; fogColour = now.ambient; drift.x += now.wind.x * dt; drift.z += now.wind.z * dt; } });` |

### Smoke, gas and fire

File: `shared/system-smokefire.ts`. Roots: `daytime.hour`, `weather.storm`.

| Module | Role in the system | Line to join it |
|---|---|---|
| daytime | driver | `import { dayClock } from '../shared/daytime.js';` `day: dayClock({ hour: 18.3 })` |
| weather | driver | `import { makeConditions } from '../shared/conditions.js';` `weather: makeConditions({ storm: 0.2, fog: 0 })` |
| fire | module | `env.join({ fire });` |
| jet | module | `env.join({ jet });` |
| billows | module | `env.join({ billows });` |
| explosion | module | `env.join({ explosion: ex });` |

### Picture chain

File: `shared/system-picture.ts`. Roots: `daytime.hour`.

Pass order, from the scene to the screen: bokeh, glow, post3, colour, film, lens.

The system adds: `exposure`, `filming`.

| Module | Role in the system | Line to join it |
|---|---|---|
| daytime | driver | `import { dayClock } from '../shared/daytime.js';` `day: dayClock({ hour: 18.3 })` |
| weather | driver | `import { makeConditions } from '../shared/conditions.js';` `weather: makeConditions({ storm: 0.2, fog: 0 })` |
| post3 | module | `env.join({ post3: grade });                // grade: what filmGrade() returns` |
| colour | module | `env.join({ colour: grade });               // with makePicture({ exposure: now => stops })` |
| film | module | `env.join({ film });` |
| lens | module | `env.join({ lens: flares });                // with makePicture({ camera }); call flares.done() after env.to()` |

### Wet pane

File: `shared/system-wetpane.ts`. Roots: `weather.storm`, `weather.fog`.

The system adds: `paneWet`, `paneSpeed`.

| Module | Role in the system | Line to join it |
|---|---|---|
| weather | driver | `import { makeConditions } from '../shared/conditions.js';` `weather: makeConditions({ storm: 0.45, fog: 0 })` |
| glass | module | `env.join({ glass: motion });                // motion: what wetGlassMotion() returns; the shader reads env.now.paneWet and paneMist` |
| wetglass | module | `env.join({ wetglass: sim });               // sim: what createWetGlassSim() returns` |

### Sea

File: `shared/system-seastate.ts`. Roots: `weather.storm`, `weather.fog`.

The system adds: `seaState`, `seaTime`.

| Module | Role in the system | Line to join it |
|---|---|---|
| weather | driver | `import { makeConditions } from '../shared/conditions.js';` `weather: makeConditions({ storm: 0.6, fog: 0 })` |
| sea | module | `env.join({ sea });                           // sea: what createWaterscape() returns; the toy still steps it` |
| water | module | `env.join({ water: now => { time = now.seaTime; swell = now.lakeSwell; chop = now.lakeChop; sets = now.lakeSets; rings = now.rings; } });` |
| blockwater | module | `env.join({ blockwater: harbour });                 // harbour: what makeWater() of the diorama kit returns` |

## Film and camera

### Film

Card: [`shaderbench/?m=film`](../../shaderbench/?m=film). Files: `shared/film-tsl.js`, `shared/film-gl.js`, `shared/film.js`.
Backends: WebGPU `film-tsl.js`, WebGL2 `film-gl.js`.
Scene: Albedo.
Role: Bundle. Systems: Picture chain.
Works with: Lens, Colour grade.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Frame rate | `fps` | 6 fps | 60 fps | 30 fps | Frames drawn per second. |
| Shutter angle | `shutter` | 0° | 540° | 198° | Motion blur: the share of each frame the shutter is open. 0.5 is 180°. |
| Frame blend | `blend` | 0 % | 90 % | 15 % | Share of the previous frame kept in the current one. |
| Persistence | `bulb` | 0 s | 4 s | 0 s | Long-exposure light trails: decay time of highlights, in seconds. |
| Medium | `body` | None | Digital | None | Recording medium: none, photochemical film or a digital sensor. |
| Film stock | `stock` | 50D | 800T | 500T | Tone curve, granularity and halation from the stock’s data sheet. |
| Film format | `gauge` | Super 8 | IMAX | Super 35 | Frame width: sets grain enlargement, resolution and halation radius. |
| Push / pull | `push` | -1 | 3 | 0 | Development in stops: contrast, grain and shadow density. |
| Print film (2383) | `print` | 0 | 1 | 0 | 0 is a scan of the negative; 1 is a contact print on 2383 print film. |
| Grain | `grain` | 0 | 4 | 1 | 1 is the stock’s rms granularity at this format. With no medium, 1 is Star Chart’s. |
| Grain size | `grainSize` | 0.5× | 4× | 1× | Scales the grain’s size on film. |
| Halation | `hal` | 0 | 4 | 1 | Light reflected off the film base back into the red layer. 1 is the stock’s own. |
| Halation radius | `halo` | 0 | 1 | 0 | Widens the halation from its physical radius. |
| Gate weave | `weave` | 0 px | 4 px | 0 px | Frame registration error, in CSS pixels. |
| Flicker | `flicker` | 0 % | 30 % | 0 % | Frame-to-frame exposure variation. |
| Dust, scratches | `dust` | 0 | 1 | 0 | Dust, hairs and emulsion scratches. |
| Dye fade | `fade` | 0 | 1 | 0 | Dark fading of the dyes, cyan first. Follows the stock’s dye stability. |
| Sensor | `sensor` | Full frame | CCD | Full frame | Read noise, full well and readout time of the sensor type, as measured. |
| ISO | `iso` | 0 | 12 | 4 | Stops above ISO 100. Dual-gain sensors drop their read noise at the second native ISO. |
| Sensor noise | `noise` | 0× | 4× | 1× | Shot and read noise. 1 is as measured, binned to HD; about 3.4 is per sensor pixel. |
| Chroma noise | `chroma` | 0 % | 100 % | 50 % | Share of the noise in colour, at low spatial frequency. |
| Hot pixels | `hot` | 0 | 1 | 0 | Fixed-position saturated pixels. |
| Noise reduction | `process` | 0 | 1 | 0 | In-camera noise reduction and sharpening: smoothed detail with edge halos. |
| Compression | `codec` | 0 | 1 | 0 | Low-bit-rate artefacts: macroblocks and chroma subsampling. |
| Rolling shutter | `rollShutter` | 0 ms | 40 ms | 8 ms | Sensor readout time from top to bottom. |
| Vertical smear | `smear` | 0 % | 100 % | 40 % | CCD charge smear below and above highlights. |
| Exposure | `ev` | -3 EV | 3 EV | 0 EV | Exposure compensation, before the tone curve. |
| Shutter exposure | `expose` | Off | On | Off | Links exposure to the shutter angle; 180° is neutral. |
| Temperature | `temp` | -1 | 1 | 0 | Colour temperature: negative is cooler, positive is warmer. |
| Highlight roll-off | `soft` | 0 | 1 | 0 | Highlight compression: lowers the knee of the tone curve. |
| Highlight tint | `roll` | 0 | 4 | 1 | Mixes highlights toward warm white. 1 is Star Chart’s. |

### Spacecraft camera

Card: [`shaderbench/?m=probe`](../../shaderbench/?m=probe). Files: `shared/probecam.js`.
Scene: Planet and moon.
Role: Pass. Systems: none.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Effect mix | `mix` | 0 | 1 | 1 | 0 is the clean frame. |
| Square frame | `frame` | Full view | Square | Full view | The camera’s square frame, or the whole view. |
| Frame rate | `fps` | 1 fps | 60 fps | 18 fps | Frames a second. |
| Animate | `animate` | Off | On | Off | Gives noise, faults and hits a new draw each exposure. |
| Exposure | `expo` | 0.05 s | 5 s | 0.5 s | The time between exposures, with Animate on. |
| Lines | `lines` | 50 | 1200 | 800 | Lines across the square frame. |
| Bits | `bits` | 0 | 12 | 8 | Bits per pixel. 0 is an analogue signal. |
| Gain | `gain` | 0.2 | 4 | 1.45 | Light before the curve. |
| Colour | `colour` | 0 | 1 | 1 | 0 is the clear filter in grey. |
| Red offset x | `regRx` | -4 px | 4 px | 1.4 px | The red frame’s shift along x. |
| Red offset y | `regRy` | -4 px | 4 px | 0.6 px | The red frame’s shift along y. |
| Blue offset x | `regBx` | -4 px | 4 px | -1.1 px | The blue frame’s shift along x. |
| Blue offset y | `regBy` | -4 px | 4 px | -0.8 px | The blue frame’s shift along y. |
| Vignette | `shade` | 0 | 1 | 0.14 | How much the corners darken. |
| Barrel distortion | `warp` | -0.2 | 0.3 | 0.012 | Barrel distortion at the edge. |
| Noise | `noise` | 0 | 10 | 1.4 | Random noise, in counts. |
| Coherent noise | `coherent` | 0 | 6 | 0.8 | Coherent noise from the electronics, in counts. |
| Coherent, red | `humR` | 0 | 1 | 1 | How much hum reaches the red. |
| Coherent, green | `humG` | 0 | 1 | 1 | How much hum reaches the green. |
| Coherent, blue | `humB` | 0 | 1 | 1 | How much hum reaches the blue. |
| Residual image | `ghost` | 0 | 1.5 | 0.35 | The residual image of bright areas. |
| Residual decay | `fade` | 0.05 s | 3 s | 0.6 s | How long the residual image takes to fade. |
| Reseau marks | `marks` | 0 | 1 | 1 | The camera’s marks: reseau dots, crosses, a dot grid or fiducials. |
| Reseau grid | `gridN` | 2 | 24 | 11 | Dots per side of a reseau grid. |
| Pixel aspect | `aspect` | 0.2 | 4 | 1 | A pixel’s width over its height. |
| Blur | `blur` | 0 px | 6 px | 0 px | Soft optics or a wide scan spot. |
| Lens scatter | `halo` | 0 | 1 | 0 | Wide scatter from a fogged or dirty lens. |
| Colour-frame lag | `lag` | 0 | 1 | 0 | Red from the frame before: moving things fringe in colour. |
| Amp glow | `glow` | 0 | 2 | 0 | Dark current that rises toward the readout corner. |
| Round mask | `round` | 0 | 1 | 0 | Dark round corners, as a kinescope print. |
| Gamma | `gamma` | 0.3 | 2 | 1 | The response before the steps. 0.5 is a square-root table. |
| Range low | `rangeLo` | 0 | 1 | 0 | The scene’s black in the signal range. |
| Range high | `rangeHi` | 0 | 1 | 1 | The scene’s white in the signal range. A narrow range uses few steps. |
| Contrast | `contrast` | 0.3 | 2.5 | 1 | The ground’s stretch round the middle. |
| Black point | `lift` | 0 | 0.3 | 0 | The print’s black point. |
| White point | `ceil` | 0.5 | 1 | 1 | The print’s white point. |
| Saturation | `sat` | 0 | 2.5 | 1 | Colour after the stretch. |
| Tint red | `tintR` | 0.6 | 1.2 | 1 | The print’s red. |
| Tint green | `tintG` | 0.6 | 1.2 | 1 | The print’s green. |
| Tint blue | `tintB` | 0.6 | 1.2 | 1 | The print’s blue. |
| Grain | `grain` | 0 | 20 | 0 | Film grain, in counts. |
| Grain size | `grainSize` | 1 px | 4 px | 1 px | The size of the grain clumps. |
| Chroma grain | `chroma` | 0 | 1 | 0 | Each dye layer’s own grain, as colour film. |
| Line gain noise | `lineNoise` | 0 | 10 | 0 | Each scan line’s gain jitter, in counts. |
| Line chroma noise | `lineChroma` | 0 | 1 | 0 | Line gain per colour: a line flashes in one colour. |
| Streaks | `streak` | 0 | 30 | 0 | Short bright streaks along lines, in counts. |
| Streak length | `streakLen` | 4 px | 120 px | 24 px | How long a streak runs. |
| Line jitter | `jitter` | 0 px | 3 px | 0 px | Each line’s start shift. |
| Raster lines | `raster` | 0 | 1 | 0 | Dark gaps between TV lines. |
| Pixel grid | `square` | Off | On | Off | Shows each sensor pixel as a flat square. |
| Banding | `band` | 0 | 6 | 0 | Horizontal bands, in counts. |
| Band count | `bandFreq` | 0 | 120 | 0 | Bands per frame height. |
| Strip gain step | `stripes` | 0 | 0.3 | 0 | The gain step between strips. |
| Strip width | `stripeW` | 1 px | 200 px | 32 px | How wide one strip is. |
| Strip axis | `stripeDir` | Rows | Columns | Rows | The way the strips run. |
| Strip seams | `seam` | -0.5 | 0.5 | 0 | The seam line’s light. Below 0 is dark. |
| Strip colour offset | `slip` | 0 px | 4 px | 0 px | Each strip’s colour shift. |
| Process stains | `water` | 0 | 1 | 0 | Stains from the film’s processing. |
| Dust | `dust` | 0 | 2 | 0 | Soft dark rings from dust on the optics. |
| Edge data | `edge` | 0 | 1 | 0 | The film’s grey bar and sync dashes. |
| Spin-scan bow | `bend` | -0.2 | 0.2 | 0 | Spin scan: lines bend toward the sides. |
| Spin-scan jitter | `wobble` | 0 px | 6 px | 0 px | Spin scan: each line shifts. |
| Lost lines | `lost` | 0 % | 5 % | 0 % | The share of lines with a zero-filled segment; Voyager’s own is 0.4. |
| Bit errors | `errors` | 0 % | 2 % | 0 % | The share of flipped pixels; Mariner 10’s own is 0.4. |
| Cosmic rays | `hits` | 0 % | 20 % | 0 % | The share of 16-pixel cells with a cosmic-ray streak; Cassini’s own is 3. |
| Ray length | `hitLen` | 1 px | 20 px | 6 px | How long a ray’s streak runs. |
| Hot pixels | `hot` | 0 % | 0.5 % | 0 % | The share of pixels that stay bright. |
| Readout smear | `smear` | 0 | 0.5 | 0 | Readout smear: bright light runs down its column. |
| Undershoot | `undershoot` | 0 | 2 | 0 | A dark tail after bright edges, along the line. |
| Block compression | `blocks` | 0 | 60 | 0 | Block compression: the step on each 8 x 8 block’s detail, in counts. |
| Red from red | `band.rR` | -1 | 2 | 0 | How much of the frame’s red goes into the red out. |
| Red from green | `band.rG` | -1 | 2 | 0 | How much of the frame’s green goes into the red out. |
| Red from blue | `band.rB` | -1 | 2 | 0 | How much of the frame’s blue goes into the red out. |
| Green from red | `band.gR` | -1 | 2 | 0 | How much of the frame’s red goes into the green out. |
| Green from green | `band.gG` | -1 | 2 | 0 | How much of the frame’s green goes into the green out. |
| Green from blue | `band.gB` | -1 | 2 | 0 | How much of the frame’s blue goes into the green out. |
| Blue from red | `band.bR` | -1 | 2 | 0 | How much of the frame’s red goes into the blue out. |
| Blue from green | `band.bG` | -1 | 2 | 0 | How much of the frame’s green goes into the blue out. |
| Blue from blue | `band.bB` | -1 | 2 | 0 | How much of the frame’s blue goes into the blue out. |
| Gain red | `band.gainR` | 0.1 | 3 | 1 | The red out’s light. |
| Gain green | `band.gainG` | 0.1 | 3 | 1 | The green out’s light. |
| Gain blue | `band.gainB` | 0.1 | 3 | 1 | The blue out’s light. |
| Curve red | `band.curveR` | 0.3 | 4 | 1 | Above 1 darkens mid tones: a methane band keeps only high cloud. |
| Curve green | `band.curveG` | 0.3 | 4 | 1 | Above 1 darkens mid tones: a methane band keeps only high cloud. |
| Curve blue | `band.curveB` | 0.3 | 4 | 1 | Above 1 darkens mid tones: a methane band keeps only high cloud. |
| Saturation | `band.sat` | 0 | 3 | 1 | Colour after the bands. A single band has none. |
| Tint | `band.tint` | 0 | 1 | 0 | 0 is grey, as a probe sent it; 1 is the band’s own colour. |
| Disc mask | `band.disc` | 0 | 1 | 0 | How much the toy’s mask parts the globe from space. |
| Disc glow | `band.glow` | 0 | 1 | 0 | The globe’s own light, on the day and the night side. |
| Space level | `band.space` | 0 | 1 | 0 | The level of space off the globe. |
| Corona | `band.halo` | 0 | 2 | 0 | Light past the limb, as a hydrogen corona. |
| Corona radius | `band.reach` | 0.01 | 0.5 | 0.1 | How far the halo reaches, in frame heights. |
| Albedo only | `band.flat` | 0 | 1 | 0 | Reads the colour, not the light: white cloud is bright. |
| Invert | `band.invert` | 0 | 1 | 0 | Dark shows bright, as heat through thin cloud. |

### Burnt-in titles

Card: [`shaderbench/?m=burnin`](../../shaderbench/?m=burnin). Files: `shared/burnin-tsl.js`, `shared/burnin.js`.
Scene: Albedo.
Role: Pass. Systems: none.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Title luminance | `light` | 0 | 1.5 | 0.74 | Linear light of the letters. |
| Type-on flare | `fresh` | 0 | 2 | 0.6 | Extra light in a letter as it appears. |
| Scene tint | `tint` | 0 % | 100 % | 55 % | Share of the picture’s own colour in the letters. |
| Tint sample width | `reach` | 0 % | 100 % | 70 % | How much of the picture the tint is taken from. |
| Luminance ceiling | `ground` | 0 | 0.5 | 0.022 | The most linear light behind the letters; a darker picture stays as it is. |
| Background density | `pool` | 0 % | 100 % | 94 % | Strength of the shade behind the letters. |
| Background feather | `spread` | 10 ‰ | 400 ‰ | 175 ‰ | How far the shade runs past the letters, against the frame height. |
| Edge blur | `soft` | 0 ‰ | 6 ‰ | 1.1 ‰ | The blur’s radius, against the frame height. |
| Lateral colour | `register` | 0 ‰ | 4 ‰ | 0.4 ‰ | How far red and blue part, against the frame height. |
| Halation | `glow` | 0 | 2 | 0.5 | Light that spreads round the letters. |
| Halation colour | `halo` | 0 % | 100 % | 0 % | Share of the picture’s deep colour in the halation; 0 keeps the letters’ colour. |
| Grain | `grain` | 0 | 1 | 0.3 | Grain strength in the letters. |
| Grain size | `grainSize` | 0.5 ‰ | 6 ‰ | 1.8 ‰ | The size of one grain, against the frame height. |
| Grain rate | `fps` | 1 fps | 30 fps | 12 fps | How often the grain changes. |
| Scene texture | `through` | 0 % | 100 % | 35 % | Share of the picture’s own noise and lines in the letters. |

### CRT screen

Card: [`shaderbench/?m=crt`](../../shaderbench/?m=crt). Files: `shared/crtscreen.js`.
Scene: Tube face.
Role: Effect. Systems: none.
Works with: Flash guard.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Barrel distortion | `warp` | 0 | 0.12 | 0.045 | Barrel curve of the tube face. |
| Corner fill | `fill` | Off | On | Off | Stretches the face to the stage corners. |
| Convergence error | `fringe` | 0 | 0.03 | 0.011 | Red and blue part toward the edge. |
| Rim width | `edge` | 0.25 | 4 | 2 | Width of the dark rim round the face. |
| Aperture grille | `mask` | 0 | 1 | 1 | How strongly the grille’s stripes show. |
| Scanlines | `scan` | 0 | 1 | 1 | How strongly the scan lines show. |
| HUD brightness | `hud` | 0 | 3 | 1 | Brightness of the drawn labels. |
| HUD glow, near | `haloNear` | 0 | 1 | 0.3 | Close glow round the labels. |
| HUD glow, wide | `haloWide` | 0 | 1 | 0.18 | Wide glow round the labels. |
| Signal echo | `echo` | 0 | 0.3 | 0 | A faint copy of the picture to the right. |
| Monochrome | `mono` | Off | On | Off | A tube with one phosphor colour. |
| Vignette | `vig` | 0 | 1 | 0.38 | How dark the corners get. |
| Vignette start | `vigIn` | 0 | 2 | 0.25 | Where the corners start to fall off. |
| Vignette end | `vigOut` | 0 | 2 | 1.1 | Where the falloff is full. |
| Glass reflection | `sheen` | 0 | 0.05 | 0.008 | Dull reflection high on the left. |
| Hum bar | `roll` | 0 | 0.2 | 0.03 | The bright band of mains hum that moves down the raster. |
| Dust | `dust` | 0 | 3 | 1 | Dust specks on the glass. |
| Smudges | `smudge` | 0 | 3 | 1 | Smudges that spread the glow. |
| Persistence | `ghost` | 0 | 0.95 | 0.35 | Share of the last frame that trails. |

### Operator camera

Card: [`shaderbench/?m=operator`](../../shaderbench/?m=operator). Files: `shared/operatorcam.js`.
Scene: Albedo.
Role: Driver. Systems: none.
Takes: `dt`.
Works with: Lens, Film.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Sway | `sway` | 0 | 6 | 1 | How far the hand moves the camera; 1 is a steady hand. |
| Sway speed | `rate` | 0.2 | 3 | 1 | How fast the hand moves; high is nervous. |
| Roll | `bank` | 0 | 4 | 1 | How much of the sway tilts the horizon. |
| Zoom factor | `zoom` | 1× | 8× | 2× | The zoom that a snap lands on. |
| Snap time | `snap` | 0.3 s | 3 s | 1.15 s | The whole snap: the push and both corrections. |
| Overshoot | `over` | 0 | 0.5 | 0.16 | How far the push goes past the mark. |
| Correction | `fix` | 0 | 0.4 | 0.12 | How far the first correction comes back past the mark. |
| Pan lag | `lag` | 0 s | 2 s | 0.4 s | How late the camera follows the subject. |
| Pan overshoot | `swing` | 0 | 0.5 | 0.15 | How far a pan swings past the subject before it settles. |
| Subject height | `high` | -0.8 | 0.8 | 0.3 | Where the subject sits: 0 is the centre, 1 the top edge. |
| Focus time | `pull` | 0 s | 2 s | 0.4 s | How late the focus follows the subject. |
| Focus miss | `miss` | 0 /m | 1 /m | 0.15 /m | How far the focus hunts off the subject in a snap. |
| Lens | `lens` | None | Fisheye | None | A lens ray-traced from its patent. None is rectilinear and free of aberrations. |
| Aberrations | `lensK` | 0× | 3× | 1× | Scales distortion, vignetting, lateral colour and astigmatism. 0 keeps the reflections. |
| Aperture | `stop` | 0 | 7 | 0 | Stops closed from wide open. Less vignetting and smaller ghosts; stronger diffraction spikes. |
| Aperture blades | `blades` | 0 | 12 | 0 | Blade count: ghost shape and number of diffraction spikes. Under 3 uses the lens’s own. |
| Distortion | `bend` | -1 | 1 | 0 | Positive is barrel, negative is pincushion. |
| Vignetting | `vig` | 0 | 1 | 0 | Corner falloff, added to the lens’s own. |
| Astigmatism | `swirl` | 0 | 1 | 0 | Tangential blur toward the corners: swirl. Added to the lens’s own. |
| Lateral colour | `split` | 0 | 4 | 1 | Lateral chromatic aberration: red and blue separate toward the frame edge. 1 is Star Chart’s. |
| Flare type | `flare` | Highlights | Moiré | Highlights | What flares, and by which model. |
| Diffraction spikes | `star` | 0 | 2 | 0 | Starburst round the source: light that bends at a straight edge in its path. |
| Spike source | `spikes` | Aperture | Woven mesh | Aperture | The edges that diffract the light into spikes. |
| Spike length | `spikeLen` | 0.2× | 3× | 1× | 1 is the source’s own. |
| Spike width | `spikeW` | 0.3× | 6× | 1× | Width of one spike at the source. |
| Spike rotation | `spikeTurn` | -90° | 90° | 0° | In degrees. |
| Spike dispersion | `spikeCa` | 0 % | 100 % | 100 % | Spectral separation along the spike: red diffracts further than blue. |
| Order spacing | `spikeGap` | 0.2× | 3× | 1× | Distance between diffraction orders. A finer mesh spreads them further. |
| Second layer | `twistK` | 0 | 2 | 1 | Intensity of the second mesh layer’s cross. |
| Layer twist | `spikeTwist` | -45° | 45° | 1.2° | Angle of the second layer to the first, in degrees. |
| Layer length | `twistLen` | 0.2× | 3× | 1× | Spike length of the second layer. |
| Layer dispersion | `twistCa` | 0 % | 100 % | 100 % | Spectral separation of the second layer. |
| Layer order spacing | `twistGap` | 0.2× | 3× | 1× | Distance between the second layer’s diffraction orders. |
| Streak | `streak` | 0 | 2 | 0 | Horizontal flare through the source. |
| Streak length | `streakLen` | 0.2× | 4× | 1× | 1 is the flare type’s own. |
| Streak width | `streakW` | 0.3× | 4× | 1× | 1 is the flare type’s own. |
| Anamorphic tint | `streakTint` | 0 % | 100 % | 100 % | Tints the streak from the light’s colour to anamorphic blue. |
| Streak echoes | `streakEcho` | 0 | 1 | 0 | Two fainter reflections above and below the main streak. |
| Temperature | `warmth` | -1 | 1 | 0 | Positive warms the streak to orange. Negative pulls it to cream. Also tints formula reflections. |
| Veiling glare | `veil` | 0 | 3 | 0 | Scattered light round the source. Anamorphic draws it as a bright core. |
| Ghosting | `ghost` | 0 | 2 | 0 | Internal reflections between lens surfaces. |
| Ghost size | `ghostSize` | 0.2× | 3× | 1× | Scale of each ghost. |
| Ghost aspect | `ghostOval` | 0.5 | 3 | 1 | Height relative to width. At 1 the reflections are round. |
| Ghost spacing | `ghostGap` | 0× | 2.5× | 1× | Distance of the ghosts from the source along the line through the frame centre. |
| Ghost dispersion | `ghostCa` | 0 % | 100 % | 0 % | Spectral separation of the ghosts along that line. |
| Rear ghosts | `ghostBack` | 0 % | 100 % | 100 % | Intensity of the ghosts beyond the source, away from the frame centre. |
| Coating | `coat` | None | Multi | Single | Anti-reflection coating of the elements. Sets ghost intensity and veiling glare. |
| Coating thickness | `coatNm` | 0 | 600 | 0 | Thickness of the coating layer. It sets the colour of the reflections. 0 uses the lens colours. |
| Thickness spread | `coatVar` | 0 nm | 300 nm | 60 nm | Variation of the thickness from surface to surface, in nm. |
| Coating saturation | `coatSat` | 0 % | 100 % | 100 % | Saturation of the interference colours. |
| Spectral ring | `ring` | 0 | 1 | 0 | Circular rainbow round the source, red outside. |
| Frame wash | `wash` | 0 | 3 | 0 | Wide glow that lifts the whole frame, as in a big blast. |
| Flare size | `size` | 0.1× | 3× | 1× | Scale of the veiling glare, the spectral ring and the frame wash. Spherical scales as a whole. |
| Diffusion filter | `mist` | 0 | 1 | 0 | Highlight bloom and lifted blacks. |
| Lens dirt | `smudge` | 0 | 1 | 0 | Smudges and dust on the front element, lit by every highlight in the frame. |
| Dirt scale | `dirtScale` | 0.5× | 3× | 1× | Size of the marks. |
| Dirt radius | `dirtArea` | 0.25× | 3× | 1× | Radius round a highlight in which the dirt shows. |
| Dirt blur | `dirtSoft` | 0 | 1 | 0 | Defocus of the marks. |
| Dirt contrast | `dirtCut` | 0.4 | 3 | 1 | Contrast of the marks: high leaves only the densest. |
| Dirt, key light | `dirt` | 0 | 4 | 1 | Smudges lit only by the light the toy names. 1 is Star Chart’s. |
| Frame rate | `fps` | 6 fps | 60 fps | 30 fps | Frames drawn per second. |
| Shutter angle | `shutter` | 0° | 540° | 198° | Motion blur: the share of each frame the shutter is open. 0.5 is 180°. |
| Frame blend | `blend` | 0 % | 90 % | 15 % | Share of the previous frame kept in the current one. |
| Persistence | `bulb` | 0 s | 4 s | 0 s | Long-exposure light trails: decay time of highlights, in seconds. |
| Medium | `body` | None | Digital | None | Recording medium: none, photochemical film or a digital sensor. |
| Film stock | `stock` | 50D | 800T | 500T | Tone curve, granularity and halation from the stock’s data sheet. |
| Film format | `gauge` | Super 8 | IMAX | Super 35 | Frame width: sets grain enlargement, resolution and halation radius. |
| Push / pull | `push` | -1 | 3 | 0 | Development in stops: contrast, grain and shadow density. |
| Print film (2383) | `print` | 0 | 1 | 0 | 0 is a scan of the negative; 1 is a contact print on 2383 print film. |
| Grain | `grain` | 0 | 4 | 1 | 1 is the stock’s rms granularity at this format. With no medium, 1 is Star Chart’s. |
| Grain size | `grainSize` | 0.5× | 4× | 1× | Scales the grain’s size on film. |
| Halation | `hal` | 0 | 4 | 1 | Light reflected off the film base back into the red layer. 1 is the stock’s own. |
| Halation radius | `halo` | 0 | 1 | 0 | Widens the halation from its physical radius. |
| Gate weave | `weave` | 0 px | 4 px | 0 px | Frame registration error, in CSS pixels. |
| Flicker | `flicker` | 0 % | 30 % | 0 % | Frame-to-frame exposure variation. |
| Dust, scratches | `dust` | 0 | 1 | 0 | Dust, hairs and emulsion scratches. |
| Dye fade | `fade` | 0 | 1 | 0 | Dark fading of the dyes, cyan first. Follows the stock’s dye stability. |
| Sensor | `sensor` | Full frame | CCD | Full frame | Read noise, full well and readout time of the sensor type, as measured. |
| ISO | `iso` | 0 | 12 | 4 | Stops above ISO 100. Dual-gain sensors drop their read noise at the second native ISO. |
| Sensor noise | `noise` | 0× | 4× | 1× | Shot and read noise. 1 is as measured, binned to HD; about 3.4 is per sensor pixel. |
| Chroma noise | `chroma` | 0 % | 100 % | 50 % | Share of the noise in colour, at low spatial frequency. |
| Hot pixels | `hot` | 0 | 1 | 0 | Fixed-position saturated pixels. |
| Noise reduction | `process` | 0 | 1 | 0 | In-camera noise reduction and sharpening: smoothed detail with edge halos. |
| Compression | `codec` | 0 | 1 | 0 | Low-bit-rate artefacts: macroblocks and chroma subsampling. |
| Rolling shutter | `rollShutter` | 0 ms | 40 ms | 8 ms | Sensor readout time from top to bottom. |
| Vertical smear | `smear` | 0 % | 100 % | 40 % | CCD charge smear below and above highlights. |
| Exposure | `ev` | -3 EV | 3 EV | 0 EV | Exposure compensation, before the tone curve. |
| Shutter exposure | `expose` | Off | On | Off | Links exposure to the shutter angle; 180° is neutral. |
| Temperature | `temp` | -1 | 1 | 0 | Colour temperature: negative is cooler, positive is warmer. |
| Highlight roll-off | `soft` | 0 | 1 | 0 | Highlight compression: lowers the knee of the tone curve. |
| Highlight tint | `roll` | 0 | 4 | 1 | Mixes highlights toward warm white. 1 is Star Chart’s. |

## Light and lens

### Glow

Card: [`shaderbench/?m=glow`](../../shaderbench/?m=glow). Files: `shared/glow.js`.
Scene: Albedo.
Role: Pass. Systems: none.
Works with: Flash guard.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Threshold | `threshold` | 0 | 2 | 0.8 | Light above this level blooms. |
| Clamp | `cap` | 1 | 64 | 6 | The most one pixel adds to the bloom. |
| Mip levels | `levels` | 2 | 6 | 5 | Blur steps. More steps make a wider glow. |
| Strength | `strength` | 0 | 2 | 0.6 | How much bloom is mixed into the picture. 0 is off. |
| Falloff | `falloff` | 0 % | 100 % | 0 % | Weakens the wide levels, so the glow stays tight. |
| Soft knee | `knee` | 0 % | 100 % | 0 % | Eases light in round the threshold, as a share of it. |

### Lens

Card: [`shaderbench/?m=lens`](../../shaderbench/?m=lens). Files: `shared/film-tsl.js`, `shared/film-gl.js`, `shared/lens-fx.js`.
Backends: WebGPU `film-tsl.js`, WebGL2 `film-gl.js`.
Scene: Albedo.
Role: Part. Systems: Picture chain.
Takes: `key`, `keyColour`, `keyLevel`, `sunShare`.
Works with: Film.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Lens | `lens` | None | Fisheye | None | A lens ray-traced from its patent. None is rectilinear and free of aberrations. |
| Aberrations | `lensK` | 0× | 3× | 1× | Scales distortion, vignetting, lateral colour and astigmatism. 0 keeps the reflections. |
| Aperture | `stop` | 0 | 7 | 0 | Stops closed from wide open. Less vignetting and smaller ghosts; stronger diffraction spikes. |
| Aperture blades | `blades` | 0 | 12 | 0 | Blade count: ghost shape and number of diffraction spikes. Under 3 uses the lens’s own. |
| Distortion | `bend` | -1 | 1 | 0 | Positive is barrel, negative is pincushion. |
| Vignetting | `vig` | 0 | 1 | 0 | Corner falloff, added to the lens’s own. |
| Astigmatism | `swirl` | 0 | 1 | 0 | Tangential blur toward the corners: swirl. Added to the lens’s own. |
| Lateral colour | `split` | 0 | 4 | 1 | Lateral chromatic aberration: red and blue separate toward the frame edge. 1 is Star Chart’s. |
| Flare type | `flare` | Highlights | Moiré | Highlights | What flares, and by which model. |
| Diffraction spikes | `star` | 0 | 2 | 0 | Starburst round the source: light that bends at a straight edge in its path. |
| Spike source | `spikes` | Aperture | Woven mesh | Aperture | The edges that diffract the light into spikes. |
| Spike length | `spikeLen` | 0.2× | 3× | 1× | 1 is the source’s own. |
| Spike width | `spikeW` | 0.3× | 6× | 1× | Width of one spike at the source. |
| Spike rotation | `spikeTurn` | -90° | 90° | 0° | In degrees. |
| Spike dispersion | `spikeCa` | 0 % | 100 % | 100 % | Spectral separation along the spike: red diffracts further than blue. |
| Order spacing | `spikeGap` | 0.2× | 3× | 1× | Distance between diffraction orders. A finer mesh spreads them further. |
| Second layer | `twistK` | 0 | 2 | 1 | Intensity of the second mesh layer’s cross. |
| Layer twist | `spikeTwist` | -45° | 45° | 1.2° | Angle of the second layer to the first, in degrees. |
| Layer length | `twistLen` | 0.2× | 3× | 1× | Spike length of the second layer. |
| Layer dispersion | `twistCa` | 0 % | 100 % | 100 % | Spectral separation of the second layer. |
| Layer order spacing | `twistGap` | 0.2× | 3× | 1× | Distance between the second layer’s diffraction orders. |
| Streak | `streak` | 0 | 2 | 0 | Horizontal flare through the source. |
| Streak length | `streakLen` | 0.2× | 4× | 1× | 1 is the flare type’s own. |
| Streak width | `streakW` | 0.3× | 4× | 1× | 1 is the flare type’s own. |
| Anamorphic tint | `streakTint` | 0 % | 100 % | 100 % | Tints the streak from the light’s colour to anamorphic blue. |
| Streak echoes | `streakEcho` | 0 | 1 | 0 | Two fainter reflections above and below the main streak. |
| Temperature | `warmth` | -1 | 1 | 0 | Positive warms the streak to orange. Negative pulls it to cream. Also tints formula reflections. |
| Veiling glare | `veil` | 0 | 3 | 0 | Scattered light round the source. Anamorphic draws it as a bright core. |
| Ghosting | `ghost` | 0 | 2 | 0 | Internal reflections between lens surfaces. |
| Ghost size | `ghostSize` | 0.2× | 3× | 1× | Scale of each ghost. |
| Ghost aspect | `ghostOval` | 0.5 | 3 | 1 | Height relative to width. At 1 the reflections are round. |
| Ghost spacing | `ghostGap` | 0× | 2.5× | 1× | Distance of the ghosts from the source along the line through the frame centre. |
| Ghost dispersion | `ghostCa` | 0 % | 100 % | 0 % | Spectral separation of the ghosts along that line. |
| Rear ghosts | `ghostBack` | 0 % | 100 % | 100 % | Intensity of the ghosts beyond the source, away from the frame centre. |
| Coating | `coat` | None | Multi | Single | Anti-reflection coating of the elements. Sets ghost intensity and veiling glare. |
| Coating thickness | `coatNm` | 0 | 600 | 0 | Thickness of the coating layer. It sets the colour of the reflections. 0 uses the lens colours. |
| Thickness spread | `coatVar` | 0 nm | 300 nm | 60 nm | Variation of the thickness from surface to surface, in nm. |
| Coating saturation | `coatSat` | 0 % | 100 % | 100 % | Saturation of the interference colours. |
| Spectral ring | `ring` | 0 | 1 | 0 | Circular rainbow round the source, red outside. |
| Frame wash | `wash` | 0 | 3 | 0 | Wide glow that lifts the whole frame, as in a big blast. |
| Flare size | `size` | 0.1× | 3× | 1× | Scale of the veiling glare, the spectral ring and the frame wash. Spherical scales as a whole. |
| Diffusion filter | `mist` | 0 | 1 | 0 | Highlight bloom and lifted blacks. |
| Lens dirt | `smudge` | 0 | 1 | 0 | Smudges and dust on the front element, lit by every highlight in the frame. |
| Dirt scale | `dirtScale` | 0.5× | 3× | 1× | Size of the marks. |
| Dirt radius | `dirtArea` | 0.25× | 3× | 1× | Radius round a highlight in which the dirt shows. |
| Dirt blur | `dirtSoft` | 0 | 1 | 0 | Defocus of the marks. |
| Dirt contrast | `dirtCut` | 0.4 | 3 | 1 | Contrast of the marks: high leaves only the densest. |
| Dirt, key light | `dirt` | 0 | 4 | 1 | Smudges lit only by the light the toy names. 1 is Star Chart’s. |

### Flash guard

Card: [`shaderbench/?m=guard`](../../shaderbench/?m=guard). Files: `shared/flashguard.js`.
Scene: Test card.
Role: Part. Systems: none.
Works with: Glow, CRT screen.

### Scene GI

Card: [`shaderbench/?m=probegi`](../../shaderbench/?m=probegi). Files: `shared/probegi.js`, `shared/raygi.js`.
Scene: Plaster room.
Role: Effect. Systems: none.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| GI intensity | `gain` | 0 | 4 | 1 | How strong the bounced light is; 0 is direct light only. |
| Colour bleeding | `bleed` | 0 | 2 | 1 | How much colour a surface gives to the light it returns; 0 is grey. |
| Bounces | `bounces` | 1 | 4 | 2 | How many times light bounces; each one costs a pass when the light changes. |
| Normal bias | `bias` | 0 m | 1 m | 0.2 m | Moves the lookup off the surface, so flat walls get no dark spots. |
| Visibility test | `vis` | 0 % | 100 % | 100 % | Stops light that leaks through walls; 0 is off. |
| Paths per pixel | `rays` | 1 | 8 | 2 | New light paths in each frame; more cost more and clear the noise sooner. |
| Sample limit | `samples` | 16 | 2048 | 512 | Paths per pixel before the picture holds still and costs nothing. |
| Denoiser | `soft` | 0 % | 200 % | 100 % | Smooths the noise of the first frames, and fades as samples arrive. |
| Resolution | `res` | 25 % | 100 % | 50 % | The size of the light picture against the frame; edges stay sharp. |

### Screen-space GI and reflections

Card: [`shaderbench/?m=screenlight`](../../shaderbench/?m=screenlight). Files: `shared/screenlight-tsl.js`.
Backends: WebGPU `screenlight-tsl.js`, WebGL2 `screenlight-tsl.js`.
Scene: Test room.
Role: Pass. Systems: none.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| AO on | `shadeOn` | Off | On | On | Contact shade in the corners and under things. |
| GI on | `bounceOn` | Off | On | On | Light that bounces off one surface onto the next. |
| Slices | `slices` | 1 | 4 | 2 | Directions each pixel searches; more is smoother and slower. |
| Steps | `steps` | 1 | 32 | 8 | Samples along each direction. |
| Radius | `radius` | 1 m | 25 m | 12 m | How far bounce light and shade reach. |
| Sample exponent | `spread` | 1 | 3 | 2 | Keeps the samples near the pixel; higher holds near detail. |
| Thickness | `thick` | 0.01 m | 10 m | 1 m | How deep a surface counts as solid. |
| Backface light | `back` | 0 | 1 | 0 | Light that the backs of surfaces give. |
| AO intensity | `aoAmt` | 0 | 4 | 1.5 | The strength of the contact shade. |
| GI intensity | `giAmt` | 0 | 100 | 10 | The strength of the bounced light. |
| AO radius | `gRadius` | 0.05 m | 4 m | 2 m | How far the shade reaches. |
| AO thickness | `gThick` | 0.01 m | 8 m | 4 m | How deep a surface counts as solid. |
| AO intensity | `gScale` | 0 | 3 | 1.5 | The strength of the shade. |
| AO falloff | `gFalloff` | 0 | 1 | 0.5 | How fast the shade fades with distance. |
| Samples | `gSamples` | 4 | 32 | 16 | Samples for each pixel; more is smoother and slower. |
| Resolution | `gRes` | 25 % | 100 % | 50 % | The shade buffer’s size against the frame. |
| Temporal AA | `taa` | Off | On | On | Blends frames to remove the noise. |
| Denoise | `denoise` | Off | Temporal | Spatial | Filters shade and bounce before smoothing; GTAO takes the spatial filter only. |
| Denoise radius | `dnRadius` | 1 px | 10 px | 5 px | How far the filter reaches. |
| Luma weight | `dnLuma` | 0 | 20 | 5 | Keeps edges between light and dark; higher blurs across them less. |
| Depth weight | `dnDepth` | 0 | 20 | 5 | Keeps edges between near and far things. |
| Normal weight | `dnNormal` | 0 | 20 | 5 | Keeps edges where surfaces turn. |
| Quality | `quality` | 0 | 1 | 0.5 | Steps each ray takes; 1 is the most. |
| Ray distance | `reach` | 0 m | 200 m | 60 m | How far a ray travels. |
| Thickness | `rThick` | 0 m | 2 m | 0.5 m | How deep a surface counts as a hit. |
| Strength | `amount` | 0 | 2 | 1 | The strength of the reflection. |
| Edge fade | `edge` | 0 % | 50 % | 20 % | Fades reflections near the frame edge. |
| Clamp | `clamp` | 1 | 50 | 10 | The brightest pixel a reflection can show. |
| Resolution | `res` | 25 % | 100 % | 100 % | The reflection buffer’s size against the frame. |
| Binary refine | `refine` | Off | On | Off | A search that pins each hit; sharper and slower. |
| Blur | `blur` | 1 | 3 | 2 | Blur quality for rough surfaces. |
| Dielectrics | `nonMetal` | Off | On | On | Stone, paint and wet road reflect too, not only metal. |
| Specular bias | `bias` | 0 | 1 | 0.5 | Pulls rays toward the mirror direction, for less noise. |
| Reflection radius | `rDnRadius` | 1 px | 10 px | 5 px | How far the filter reaches. |
| Reflection luma weight | `rDnLuma` | 0 | 20 | 5 | Keeps edges between light and dark; higher blurs across them less. |
| Reflection depth weight | `rDnDepth` | 0 | 20 | 5 | Keeps edges between near and far things. |
| Reflection normal weight | `rDnNormal` | 0 | 20 | 5 | Keeps edges where surfaces turn. |

### Baked light

Card: [`shaderbench/?m=bakedlight`](../../shaderbench/?m=bakedlight). Files: `shared/bakedlight-tsl.js`.
Backends: WebGPU `bakedlight-tsl.js`, WebGL2 `bakedlight-tsl.js`.
Scene: Stair corner.
Role: Effect. Systems: none.
Takes: `lamps`, `ambient`.
Works with: Screen-space GI and reflections.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Intensity | `gain` | 0× | 2× | 1× | Level of all the baked light. 0 is dark. |
| Relief | `relief` | 0× | 2× | 1× | How much bumps catch each light. 0 is flat. |
| Bounce share | `bounce` | 0 % | 100 % | 30 % | How much the surface adds to the bounced light on screen. |

### Bokeh

Card: [`shaderbench/?m=bokeh`](../../shaderbench/?m=bokeh). Files: `shared/bokeh-tsl.js`.
Backends: WebGPU `bokeh-tsl.js`, WebGL2 `bokeh-tsl.js`.
Scene: Albedo.
Role: Pass. Systems: none.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Disc size | `radius` | 0 % | 6 % | 1.8 % | The largest disc, as a share of the frame height. |
| Focus distance | `focus` | 0.5 m | 60 m | 6 m | The distance where the picture is sharp. |
| Range | `range` | 0.5 m | 60 m | 10 m | How far from the focus distance the disc reaches full size. |
| Blades | `blades` | 0 | 9 | 0 | 0 to 2 keep the disc round. 3 to 9 give an aperture polygon. |
| Hot point | `hotT` | 0 | 4 | 1 | The brightness where a pixel counts as a light. |
| Hot weight | `hotW` | 0 | 20 | 2 | Brightens lights before the blur, so they open into bright discs. |
| Rim | `rim` | 0 | 1 | 0.3 | 0 gives an even disc. 1 gives a bright ring at the edge. |
| Edges | `edge` | 0 | 1 | 0 | Keeps sharp things out of the blur. Above 0 frays half-sharp lamps. |
| Resolution | `res` | 25 % | 100 % | 100 % | The blur buffer’s size, as a share of the frame. |

### Block light

Card: [`shaderbench/?m=blocklight`](../../shaderbench/?m=blocklight). Files: `shared/diorama/light.js`.
Scene: Cut-open block.
Role: Effect. Systems: none.
Takes: `key`, `keyColour`, `ambient`, `lamps`.
Works with: Scene GI, Vehicles.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Room light | `room` | 0× | 6× | 1.6× | How bright the lit ceilings indoors and underground are. |
| Shadow softness | `sun` | 0 | 0.2 | 0.03 | How fast a shadow's edge widens with the way from what casts it. |

### Traced shadows

Card: [`shaderbench/?m=blockshade`](../../shaderbench/?m=blockshade). Files: `shared/diorama/shade.js`.
Scene: Cut-open block.
Role: Pass. Systems: none.
Takes: `key`.
Works with: Block light, Vehicles, People.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Resolution | `share` | 0 % | 100 % | 50 % | The size of the traced picture against the frame; 0 leaves the shadow map alone. |
| Edge softness | `wide` | 0× | 2× | 0.4× | How soft a traced edge is, against the softness of the big shadows. |

### Lamp shadows

Card: [`shaderbench/?m=lampshade`](../../shaderbench/?m=lampshade). Files: `shared/diorama/lampshade.js`.
Scene: Cut-open block.
Role: Pass. Systems: none.
Takes: `lamps`.
Works with: Traced shadows, Block light, Vehicles, People.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Strength | `strength` | 0× | 4× | 2.5× | How dark a lamp's shadow is; 1 is true to life, and more reads better at night. |
| Lamp size | `size` | 0.05 m | 2 m | 0.5 m | How wide a lamp is: a wider one makes softer shadows. |

### Block screen light

Card: [`shaderbench/?m=blockscreen`](../../shaderbench/?m=blockscreen). Files: `shared/diorama/screen.js`.
Scene: Cut-open block.
Role: Pass. Systems: none.
Takes: `wet`.
Works with: Block light, Puddle mirror, Vehicles.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Contact shade | `shade` | 0× | 2× | 1× | How dark a corner or the ground under a vehicle gets. |
| Shade reach | `reach` | 0.2 m | 4 m | 1.3 m | How far away a thing can be and still shade a point. |
| Reflections | `mirror` | 0 % | 100 % | 100 % | How much paint, glass and wet ground mirror the picture itself. |
| Ray steps | `steps` | 8 | 64 | 28 | How many looks each ray takes; few steps miss thin things. |
| Ray length | `far` | 5 m | 80 m | 40 m | How far a ray goes before it takes the sky. |
| Resolution | `share` | 20 % | 100 % | 50 % | The size of the small picture against the frame. |

### Gobo

Card: [`shaderbench/?m=gobo`](../../shaderbench/?m=gobo). Files: `shared/gobo.js`.
Scene: Plaster wall.
Role: Part. Systems: none.
Takes: `sun`.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Leaf cover | `cover` | 0.3 | 1.6 | 1 | How much of the crown holds leaves. |
| Leaf type | `kind` | Default | Blossom | Default | The leaf’s shape and how it stands on the twig. |
| Penumbra | `soft` | 0.2 | 3 | 1 | How far the leaves stand from the wall; far is softer. |
| Depth | `depth` | 0 | 1 | 1 | How much light a leaf or a stick stops. |
| Sun angular size | `size` | 0.25× | 4× | 1× | The sun’s disc against the real one; a big sun blurs more. |
| Sun azimuth | `az` | 0° | 80° | 58° | The sun’s angle to the left of the wall’s normal. |
| Sun elevation | `el` | 5° | 80° | 28° | The sun’s height; a low sun stretches each dapple. |
| Wind | `breeze` | 0 | 1 | 0.35 | Moves the branches, each on its own spring. |
| Lamp sway | `sway` | 0 | 1 | 0 | Swings the light, as a street lamp on a pole. |
| Blur taps | `taps` | 25 % | 100 % | 100 % | The share of the blur’s samples; fewer is faster. |

### Far lights

Card: [`shaderbench/?m=farlights`](../../shaderbench/?m=farlights). Files: `shared/farlights-tsl.js`.
Backends: WebGPU `farlights-tsl.js`, WebGL2 `farlights-tsl.js`.
Scene: Night town.
Role: Effect. Systems: none.
Takes: `lamps`, `time`.
Works with: Daytime, Surfaces, Screen-space GI and reflections, Fog.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Intensity | `intensity` | 0× | 4× | 1× | How bright the lamps are. |
| Point size | `size` | 0.5 px | 4 px | 0.8 px | The smallest radius of a point. A larger point is dimmer, so its light stays the same. |
| Glare | `glare` | 0× | 4× | 1× | The soft halo round each point: the eye, the lens and the haze. |
| Pool of light | `pool` | 0× | 4× | 1× | The street and the trees that each lamp lights up. |
| Flicker | `flicker` | 0× | 3× | 1× | How much warm air makes the lights twinkle. It grows with distance; 1 is a mild evening. |
| Behind leaves | `leaves` | 0 % | 100 % | 35 % | The share of lights that moving branches cover now and then. |
| Colour flicker | `colour` | 0 % | 100 % | 40 % | How far red and blue twinkle apart. |
| Beacon pulse | `pulse` | 0 % | 100 % | 100 % | How deep the red beacons on tall roofs pulse. |
| Image motion | `dance` | 0 px | 2 px | 0.35 px | How far a light jumps about at ten kilometres. |

### Reflection probe

Card: [`shaderbench/?m=reflectprobe`](../../shaderbench/?m=reflectprobe). Files: `shared/reflectprobe-tsl.js`.
Backends: WebGPU `reflectprobe-tsl.js`, WebGL2 `reflectprobe-tsl.js`.
Scene: Test room.
Role: Effect. Systems: none.
Works with: Screen-space GI and reflections, Daytime, Surfaces, Vehicles.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Strength | `amount` | 0 % | 100 % | 100 % | How much of the captured scene shows. At 0 only the sky reflects. |
| Capture distance | `reach` | 10 m | 200 m | 60 m | Things farther away than this do not reflect. |
| Box projection | `box` | Off | On | On | Puts near walls and ground at their true place in the reflection. |
| Faces per frame | `faces` | 1 | 6 | 1 | Parts of the capture drawn in one frame; 6 is quickest and costs most. |

## Post

### Grade

Card: [`shaderbench/?m=grade`](../../shaderbench/?m=grade). Files: `shared/grade-tsl.js`, `shared/grade-gl.js`, `shared/grade-fx.js`.
Backends: WebGPU `grade-tsl.js`, WebGL2 `grade-gl.js`.
Scene: Albedo.
Role: Pass. Systems: Picture chain.
Takes: `exposure`.
Works with: Film.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Exposure | `ev` | -6 | 6 | 0 | In stops, before the tone curve. |
| Tone curve | `curve` | None | PBR Neutral | None | Maps scene light to the range of the screen. |
| Mid-grey | `mid` | 0 | 0.5 | 0 | Screen luminance of an 18 % grey card, so curves compare at one level. 0 is the curve’s own. |
| Shoulder start | `knee` | 0.3 | 0.98 | 0.8 | Level above which the curve rolls off. Below it the picture is unchanged. |
| White point | `white` | 1× | 32× | 4× | Scene light that becomes white, per channel. |
| White point | `habWhite` | 1× | 32× | 11.2× | Scene light that becomes white. W in the published curve. |
| Shoulder strength | `habShoulder` | 0.05 | 1 | 0.15 | A in the published curve. |
| Linear strength | `habLinear` | 0.1 | 1 | 0.5 | B in the published curve. |
| Linear angle | `habAngle` | 0.01 | 1 | 0.1 | C in the published curve. |
| Toe strength | `habToe` | 0.05 | 1 | 0.2 | D in the published curve. |
| White point | `agxWhite` | 3 EV | 10 EV | 6.5 EV | Stops above 18 % grey that become white. |
| Black point | `agxBlack` | 4 | 14 | 10 | Stops below 18 % grey that become black. |
| Contrast | `agxSlope` | 1.5 | 4 | 2 | Slope of the curve at 18 % grey. |
| Shoulder power | `agxShoulder` | 1.2 | 6 | 3.25 | High holds the slope longer, then rolls off sharply. |
| Toe power | `agxToe` | 1.2 | 6 | 3 | High holds the slope longer, then falls off sharply. |
| Compression start | `pbrStart` | 0.3 | 0.95 | 0.8 | Level above which highlights compress. Below it base colours stay as they are. |
| Desaturation | `pbrDesat` | 0 | 1 | 0.15 | How fast a compressed highlight turns white. |
| Temperature | `temp` | -200 | 200 | 0 | Shifts the white along the blackbody line. Plus is warmer. −159 makes 3200 K light neutral. |
| Tint | `tint` | -40 | 40 | 0 | Shift of the white across the blackbody line, in thousandths of Duv. Plus is magenta, minus green. |
| Lift | `lift` | -0.3 | 0.3 | 0 | Raises or lowers the shadows. The white end stays. |
| Lift tint | `liftC` | 0 % | 100 % | 0 % | Distance from the centre of the wheel. Grey keeps its luminance. |
| Lift hue | `liftH` | 0° | 360° | 0° | Direction on the wheel: 0 is red, 120 green, 240 blue. |
| Gamma | `gamma` | 0.5 | 1.5 | 1 | Raises or lowers the midtones. Black and the white end stay. |
| Gamma tint | `gammaC` | 0 % | 100 % | 0 % | Distance from the centre of the wheel. Grey keeps its luminance. |
| Gamma hue | `gammaH` | 0° | 360° | 0° | Direction on the wheel: 0 is red, 120 green, 240 blue. |
| Gain | `gain` | 0.5 | 1.5 | 1 | Scales the highlights. Black stays. |
| Gain tint | `gainC` | 0 % | 100 % | 0 % | Distance from the centre of the wheel. Grey keeps its luminance. |
| Gain hue | `gainH` | 0° | 360° | 0° | Direction on the wheel: 0 is red, 120 green, 240 blue. |
| Offset | `offset` | -0.3 | 0.3 | 0 | Moves every level by the same amount, as printer lights do. |
| Offset tint | `offsetC` | 0 % | 100 % | 0 % | Distance from the centre of the wheel. Grey keeps its luminance. |
| Offset hue | `offsetH` | 0° | 360° | 0° | Direction on the wheel: 0 is red, 120 green, 240 blue. |
| Contrast | `contrast` | 0.5 | 2 | 1 | Slope of the picture in stops, per channel. The pivot stays. |
| Pivot | `pivot` | -4 | 4 | 0 | Level that contrast leaves alone, in stops from 18 % grey. |
| Luma curve | `curY` | 0 % | 100 % | 0 % | How much of the curve acts. It moves luminance; hue and chromaticity hold. |
| Black | `curY0` | -3 | 3 | 0 | Shift of black, in stops of the log scale. Plus gives matte blacks. |
| −3 EV | `curY1` | -3 | 3 | -0.5 | Shift of this point, in stops. The curve never turns back. |
| Mid-grey | `curY2` | -3 | 3 | 0 | Shift of this point, in stops. The curve never turns back. |
| +3 EV | `curY3` | -3 | 3 | 0.4 | Shift of this point, in stops. The curve never turns back. |
| +6 EV | `curY4` | -3 | 3 | 0 | Shift of this point, in stops. The curve never turns back. |
| Red curve | `curR` | 0 % | 100 % | 0 % | How much of the curve acts on the red channel. |
| Black | `curR0` | -3 | 3 | -0.2 | Shift of black, in stops of the log scale. Plus gives matte blacks. |
| −3 EV | `curR1` | -3 | 3 | -0.5 | Shift of this point, in stops. The curve never turns back. |
| Mid-grey | `curR2` | -3 | 3 | 0 | Shift of this point, in stops. The curve never turns back. |
| +3 EV | `curR3` | -3 | 3 | 0.4 | Shift of this point, in stops. The curve never turns back. |
| +6 EV | `curR4` | -3 | 3 | 0.2 | Shift of this point, in stops. The curve never turns back. |
| Green curve | `curG` | 0 % | 100 % | 0 % | How much of the curve acts on the green channel. |
| Black | `curG0` | -3 | 3 | 0 | Shift of black, in stops of the log scale. Plus gives matte blacks. |
| −3 EV | `curG1` | -3 | 3 | -0.3 | Shift of this point, in stops. The curve never turns back. |
| Mid-grey | `curG2` | -3 | 3 | 0 | Shift of this point, in stops. The curve never turns back. |
| +3 EV | `curG3` | -3 | 3 | 0.3 | Shift of this point, in stops. The curve never turns back. |
| +6 EV | `curG4` | -3 | 3 | 0 | Shift of this point, in stops. The curve never turns back. |
| Blue curve | `curB` | 0 % | 100 % | 0 % | How much of the curve acts on the blue channel. |
| Black | `curB0` | -3 | 3 | 0.4 | Shift of black, in stops of the log scale. Plus gives matte blacks. |
| −3 EV | `curB1` | -3 | 3 | 0.4 | Shift of this point, in stops. The curve never turns back. |
| Mid-grey | `curB2` | -3 | 3 | 0 | Shift of this point, in stops. The curve never turns back. |
| +3 EV | `curB3` | -3 | 3 | -0.4 | Shift of this point, in stops. The curve never turns back. |
| +6 EV | `curB4` | -3 | 3 | -0.5 | Shift of this point, in stops. The curve never turns back. |
| Hue vs saturation | `hueSat` | 0 % | 100 % | 0 % | How much of the curve acts. It scales the chroma of each hue, in Oklab. |
| Red | `hueSat0` | -1 | 1 | 0 | Change of chroma at this hue. −100 % is grey. |
| Yellow | `hueSat1` | -1 | 1 | -0.2 | Change of chroma at this hue. −100 % is grey. |
| Green | `hueSat2` | -1 | 1 | -0.5 | Change of chroma at this hue. −100 % is grey. |
| Cyan | `hueSat3` | -1 | 1 | 0.3 | Change of chroma at this hue. −100 % is grey. |
| Blue | `hueSat4` | -1 | 1 | 0.2 | Change of chroma at this hue. −100 % is grey. |
| Magenta | `hueSat5` | -1 | 1 | -0.3 | Change of chroma at this hue. −100 % is grey. |
| Shadow tint | `shC` | 0 % | 100 % | 0 % | Chroma added to the shadows. Luminance holds. |
| Shadow hue | `shH` | 0° | 360° | 200° | Direction on the wheel: 0 is red, 120 green, 240 blue. |
| Highlight tint | `hiC` | 0 % | 100 % | 0 % | Chroma added to the highlights. Luminance holds. |
| Highlight hue | `hiH` | 0° | 360° | 35° | Direction on the wheel: 0 is red, 120 green, 240 blue. |
| Balance | `split` | -4 | 4 | 0 | Level where the two tints meet, in stops from 18 % grey. |
| Saturation | `sat` | 0 % | 200 % | 100 % | Chroma of every colour, in Oklab. Hue and lightness hold. 0 is monochrome. |
| Vibrance | `vib` | -1 | 1 | 0 | Chroma of weak colours. Strong colours and skin tones move less. |
| Overlay | `check` | Off | Clipping | Off | Shows levels in place of the picture. |
| Dither | `dither` | 0 LSB | 2 LSB | 1 LSB | Noise before rounding to 8 bits, so dark gradients show no bands. 1 is one step of 255. |

## Sky and weather

### Daytime

Card: [`shaderbench/?m=daytime`](../../shaderbench/?m=daytime). Files: `shared/daytime.js`.
Scene: Albedo.
Role: Driver. Systems: Sky and weather, Smoke, gas and fire, Picture chain.
Gives: `hour`, `sun`, `moon`, `key`, `keyColour`, `keyLevel`, `ambient`, `day`, `night`, `stars`, `lamps`, `cloudLight`.
Works with: Weather, Cloud deck, Sea, Fog.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Time of day | `hour` | 0 | 24 | 23 | The hour on the scene’s clock. The sun, the sky and the lamps follow it. |
| Clock ease | `tau` | 0.1 s | 3 s | 0.6 s | How long the clock takes to reach a new hour. Low is quick. |
| Lamp fade-in | `cell` | 0.005 | 0.2 | 0.025 | How gently each lamp comes on at dusk. Low is a hard switch. |

### Clouds

Card: [`shaderbench/?m=clouds`](../../shaderbench/?m=clouds). Files: `shared/clouddeck-tsl.js`, `shared/clouds.js`, `shared/stormbase-tsl.js`, `shared/stormbase.js`.
Backends: WebGPU `clouddeck-tsl.js`, WebGL2 `clouddeck-tsl.js`.
Scene: Albedo.
Role: Effect, Part. Systems: Sky and weather.
Takes: `cover`, `time`, `cloudTravel`, `cloudLight`.
Works with: Daytime, Weather, Sea.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Cloud cover | `cover` | 0 % | 100 % | 30 % | How much of the sky the low clouds fill: 0 is clear, 1 is overcast. |
| Cloud base | `base` | 0.3 km | 4 km | 1.4 km | Height of the underside before any folds or wall cloud, in km. |
| Cloud top | `top` | 0.8 km | 8 km | 3.6 km | The tallest a cloud can stand, in km. Scattered cloud reaches about half of it. |
| Density | `dens` | 1 /km | 30 /km | 9 /km | Light lost per km of cloud. Low is thin and hazy, high is solid and white. |
| Pattern | `pattern` | 0 | 40 | 1 | Another stretch of the same sky. |
| High cloud | `high` | 0 % | 100 % | 30 % | How much of the sky the thin high sheet fills. It turns red from below after sunset. |
| High cloud height | `sheet` | 5 km | 12 km | 7 km | In km. A higher sheet keeps the sun longer after sunset. |
| Fold depth | `folds` | 0 m | 600 m | 340 m | How far the broad rolls hang below the cloud base. |
| Fold width | `span` | 0.5× | 3× | 1× | Spreads the rolls apart without changing their depth. |
| Wall cloud drop | `wall` | 0 m | 700 m | 550 m | How far the rotating cloud lowers over each updraft. |
| Edge light | `grazing` | 0× | 2× | 1× | Lights the folds facing the sun, most strongly at sunset. |
| Updraft rim | `updraftRim` | 0× | 2× | 0× | Brightens the sunlit outline of a wall cloud or funnel. |
| Shaft intensity | `gain` | 0× | 3× | 1.6× | How bright the light shafts are. 0 is off. |
| Extinction | `ext` | 1 /km | 20 /km | 7 /km | How fast the cloud shade darkens the veil. |
| Shade depth | `reach` | 0.1 km | 3 km | 0.8 km | The longest path through cloud that counts as shade. It keeps a low sun from full shade. |

### Block rain

Card: [`shaderbench/?m=blockrain`](../../shaderbench/?m=blockrain). Files: `shared/diorama/rain.js`.
Scene: Cut-open block.
Role: Effect. Systems: none.
Takes: `dt`, `rain`, `wind`, `ambient`, `lamps`.
Works with: Block light, Puddle mirror, Wet ground, World precipitation.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Density | `amount` | 0 % | 100 % | 100 % | How many of the drops fall. |
| Far intensity | `wide` | 0× | 1.5× | 0.42× | How bright the drops over the whole block are. |
| Near intensity | `near` | 0× | 1.5× | 0.7× | How bright the denser drops round the point in view are. |
| Lamp intensity | `lamps` | 0× | 10× | 3× | How strongly the street lamps light the drops. |

### Far ridge

Card: [`shaderbench/?m=farridge`](../../shaderbench/?m=farridge). Files: `shared/diorama/ridge.js`.
Scene: Cut-open block.
Role: Effect. Systems: none.
Takes: `ambient`, `cover`.
Works with: Cutaway, Block rain, Weather, Daytime.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Intensity | `gain` | 0× | 3× | 1× | How bright the outlines are against the dark. |
| Height scale | `high` | 0.2× | 3× | 1× | 1 keeps the true angles over the horizon. |
| Offset down | `drop` | 0 m | 80 m | 22 m | How far the foot stands under the street. |
| Haze distance | `haze` | 4 km | 60 km | 18 km | Outlines farther off than this are paler. |
| Foot fade | `foot` | 0 m | 1500 m | 480 m | The land under this height fades out. |
| Cloud fade | `cloud` | 0 % | 100 % | 100 % | How much rain clouds hide the tops. |

### Weather

Card: [`shaderbench/?m=weather`](../../shaderbench/?m=weather). Files: `shared/weather.js`.
Scene: Albedo.
Role: Driver. Systems: Sky and weather, Smoke, gas and fire, Picture chain, Wet pane, Sea.
Gives: `time`, `storm`, `fog`, `wind`, `windSteady`, `windDirection`, `cover`, `cloudTravel`, `rain`, `wet`, `paneRain`, `paneMist`, `rings`, `lakeSwell`, `lakeChop`, `lakeSets`, `haze`, `fogDensity`, `fogHeight`, `visibility`, `sunShare`.
Works with: Daytime, Cloud deck, Sea, World precipitation, Pane drops, Wet ground, Fog.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Storm | `storm` | 0 % | 100 % | 20 % | Wind, cloud and rain or snow, as one value. |
| Fog | `fog` | 0 % | 100 % | 0 % | Fog thickens the air and stills the wind. |

### Fog

Card: [`shaderbench/?m=fog`](../../shaderbench/?m=fog). Files: `shared/fogvolume-tsl.js`, `shared/fogvolume.js`.
Backends: WebGPU `fogvolume-tsl.js`, WebGL2 `fogvolume.js`.
Scene: Toy scenes.
Role: Effect. Systems: Sky and weather.
Takes: `key`, `keyColour`, `ambient`, `wind`, `time`.
Works with: Weather, Daytime.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Density | `density` | 0 | 4 | 1 | How thick the banks are; 1 is their own density. |
| Fog top | `top` | 20 m | 600 m | 320 m | The height where the fog ends. |
| Steps | `marchSteps` | 2 | 16 | 16 | Samples along each ray; fewer is faster and grainier. |
| Sun in-scatter | `sun` | 0 | 4 | 1 | The sun’s glow in the fog. |
| Flash | `flash` | 0 | 1 | 0 | Lightning inside the fog. |
| Turbulence | `puff` | 0 | 0.08 | 0.015 | Density noise stretched along the flow. |
| Ground drift | `drift` | 0 | 1.5 | 0.3 | Low, fast streaks along the ground. |
| Drift height | `driftH` | 0.1 m | 10 m | 0.5 m | How high the drift reaches. |
| Drift speed ratio | `driftRun` | 0× | 2× | 0.6× | How much faster the drift runs than the air. |
| Vertical sheets | `curtain` | 0 | 0.6 | 0 | Tall thin sheets along the flow. |
| Fog banks | `bank` | 0 | 0.6 | 0 | Large, slow variations in density. |
| Coverage | `cover` | 0 % | 100 % | 60 % | How much of the air the curtains and banks fill. |
| Gust gain | `gust` | 0 | 10 | 4.5 | How much a gust front thickens the fog. |
| Noise scale | `size` | 0.25 | 4 | 1 | Scales every layer’s noise. |
| Near distance | `near` | 0 m | 3 m | 0.3 m | Where the march starts. |
| Fine-step range | `far` | 4 m | 120 m | 42 m | Where the fine steps end. |
| Fine steps | `steps` | 4 | 48 | 34 | Fine steps in the near span. |
| Coarse-step range | `tail` | 0 m | 600 m | 170 m | Where the long steps end; at or under the fine-step range, no tail. |
| Coarse steps | `tailSteps` | 0 | 16 | 10 | Long steps in the tail. |
| Parts | `part` | 0 | 1 | 0 | How far the fog parts into drifts, with clear air between them. |
| Drift size | `body` | 1 m | 30 m | 6 m | How big one drift is. |
| Thinning height | `low` | 0 m | 40 m | 0 m | The height over which the fog thins; 0 is even to the top. |
| Swells | `swell` | 0 | 2 | 0 | How far the top of the fog rises and sinks as it goes by. |
| Swell size | `swellSize` | 4 m | 120 m | 24 m | How far it is from one rise to the next. |
| Gust lift | `lift` | 0 | 4 | 0 | How far a gust raises the top and the ground drift. |
| Stays aloft | `aloft` | 0 % | 100 % | 0 % | The share of the fog that does not thin with height. |

### World precipitation

Card: [`shaderbench/?m=precip`](../../shaderbench/?m=precip). Files: `shared/precipfield-tsl.js`, `shared/precipfield.js`.
Backends: WebGPU `precipfield-tsl.js`, WebGL2 `precipfield.js`.
Scene: Albedo.
Role: Effect. Systems: Sky and weather.
Takes: `dt`, `wind`, `rain`.
Works with: Weather.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Fall speed | `fall` | 0 m/s | 14 m/s | 1.1 m/s | How fast the drops fall. |
| Drop radius | `radius` | 0 mm | 4 mm | 1.8 mm | The size of a drop or a flake. |
| Radius variance | `radiusVar` | 0 mm | 4 mm | 1.6 mm | How much the size varies from drop to drop. |
| Drift width | `flutter` | 0 m | 1 m | 0.35 m | How far a flake drifts side to side. |
| Drift rate | `rate` | 0 rad/s | 4 rad/s | 1.3 rad/s | How fast a flake drifts. |
| Drift variance | `rateVar` | 0 rad/s | 4 rad/s | 2.1 rad/s | How much the drift speed varies. |
| Phase g | `lobe` | -0.5 | 0.95 | 0.55 | Above 0, drops shine when the lamp is behind them. |
| Exposure time | `expo` | 0 ms | 100 ms | 17 ms | The length of the streak: how far a drop falls in one exposure. |

## Water

### Puddle mirror

Card: [`shaderbench/?m=puddlemirror`](../../shaderbench/?m=puddlemirror). Files: `shared/diorama/puddle.js`.
Scene: Cut-open block.
Role: Pass. Systems: none.
Takes: `wet`, `rain`, `time`, `ambient`.
Works with: Block surfaces, Block light, Wet ground.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Resolution | `share` | 0 % | 100 % | 50 % | The size of the mirror picture against the frame; 0 turns the mirror off. |
| Smoothing | `keep` | 0 % | 95 % | 75 % | How much of the last picture stays; high calms small bright lamps. |
| Sky intensity | `sky` | 0× | 2× | 0.55× | How bright the sky is in the puddles. |

### Fountain

Card: [`shaderbench/?m=fountain`](../../shaderbench/?m=fountain). Files: `shared/diorama/fountain.js`.
Scene: Cut-open block.
Role: Effect. Systems: none.
Takes: `dt`, `wind`, `key`, `keyColour`, `ambient`, `lamps`.
Works with: Block light, Block rain, Puddle mirror, World precipitation.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Density | `amount` | 0 % | 100 % | 100 % | How many of the drops fly. |
| Height | `rise` | 0.2× | 3× | 1× | How high the jets rise, against the height the scene gives them. |
| Spread | `spread` | 0° | 12° | 1.6° | How far a jet opens to the sides. |
| Drop size | `width` | 0.4 cm | 4 cm | 1.6 cm | The radius of a drop. |
| Pattern | `pattern` | 0 | 2 | 1 | How the jets change with time. |
| Pattern depth | `sink` | 0 % | 100 % | 60 % | How far a jet sinks between two waves or bursts. At 0 % it never sinks. |
| Period | `period` | 1 s | 20 s | 7 s | The time from one wave or burst to the next. |
| Splash | `splash` | 0 % | 100 % | 70 % | The drops, the foam and the rings where the water lands. |
| Intensity | `light` | 0× | 3× | 1× | How bright the sun and the sky make the water. |
| Lamp intensity | `lamps` | 0× | 10× | 1.5× | How strongly the street lamps light the water. |
| Wind drift | `drift` | 0× | 3× | 1× | How far the wind carries the drops. |

### Block water

Card: [`shaderbench/?m=blockwater`](../../shaderbench/?m=blockwater). Files: `shared/diorama/water.js`.
Scene: Cut-open block.
Role: Effect. Systems: Sea.
Takes: `seaTime`, `lakeSwell`, `lakeChop`, `lakeSets`, `rings`, `key`, `keyColour`, `ambient`, `lamps`.
Works with: Block light, Block surfaces, Block rain, Puddle mirror, Water, Wet ground.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Wave slope | `waves` | 0× | 3× | 1× | How steep the waves are, against what the weather asks for. |
| Ripple size | `ringSize` | 0.1× | 3× | 0.6× | 1 makes rain rings up to 1.4 m wide. |
| Reflections | `mirror` | 0 % | 100 % | 100 % | How much of the scene the water mirrors; at 0 % only the sky shows. |
| Resolution | `share` | 10 % | 100 % | 50 % | The size of the mirror picture against the frame. |
| Smoothing | `keep` | 0 % | 95 % | 50 % | How much of the last mirror picture stays; high calms small lamps. |
| Sky intensity | `sky` | 0× | 2× | 0.4× | How bright the sky is in the water. |
| Sun glitter | `glitter` | 0 % | 100 % | 7 % | How bright the sun or the moon breaks on the waves. |
| Water brightness | `deep` | 0× | 3× | 1× | How bright the water is under its surface. |
| Lamp intensity | `lamps` | 0× | 5× | 1× | How strongly the lamps light the water itself. |
| Wake waves | `wake` | 0× | 3× | 1× | How high the waves are that a boat leaves. |
| White water | `foam` | 0× | 2× | 1× | How much white water a boat leaves. |
| White water life | `foamLife` | 2 s | 60 s | 20 s | How long the white water stays before most of it is gone. |

### Water

Card: [`shaderbench/?m=water`](../../shaderbench/?m=water). Files: `shared/water-tsl.js`, `shared/water.js`, `shared/ocean.js`.
Backends: WebGPU `water-tsl.js`, WebGL2 `water.js`.
Scene: Lake and open sea.
Role: Bundle, Effect. Systems: Sky and weather, Sea.
Takes: `storm`, `seaState`, `seaTime`, `lakeSwell`, `lakeChop`, `lakeSets`, `rings`.
Works with: Weather, Daytime, Cloud deck.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Swell slope | `swell` | 0 | 0.04 | 0.012 | The long waves’ slope. |
| Chop slope | `chop` | 0 | 0.4 | 0.16 | The fine waves’ slope. |
| Wave grouping | `sets` | 0 | 1 | 0.5 | 0 is even waves; 1 is groups with calm between. |
| Rain ripples | `rain` | 0 | 1 | 0 | How hard the rain falls on the water. |
| Ripple size | `ringSize` | 0.1× | 3× | 0.6× | 1 makes rings up to 1.4 m wide. |
| Sea model | `engine` | Ours | Storm Passage | Ours | Which sea draws. |
| Rogue waves | `rogue` | Off | On | On | A train of rogue fronts, each over 100 m tall, every 5 to 8 km. |
| Weather | `weather` | 0 | 1 | 0.85 | Dry to storm. It sets the wind, the swell, the breaking and the cloud. |
| Roller height | `waves` | 0.2× | 2× | 1× | Scales the big rollers, as a multiple of the weather’s own height. |
| Choppiness | `seaChop` | 0.2× | 2× | 1× | Scales the sideways push of the short waves. More push lays more foam. |
| Crest lean | `lean` | Off | On | Off | Crests lean ahead by their height, more on a steep sea. |
| Roller lulls | `lulls` | Off | On | On | The big rollers dip and rise along their crests. |
| Foam | `foam` | 0 | 2 | 0.8 | How much white water the breaking and the folds lay. |
| Crest foam | `foamCrest` | 0 | 2 | 1 | Foam where water breaks: the big rollers’ caps, the small whitecaps and the crest heads. |
| Head caps | `fp_headCaps` | 0 | 2 | 1 | The crisp white tops where the small waves crowd. |
| Head froth | `fp_headFroth` | 0 | 2 | 1 | The lacy froth on the crest tops. |
| Head old foam | `fp_headOld` | 0 | 2 | 0 | Old foam that drains into a net round the heads. |
| Roller caps | `fp_rollerCaps` | 0 | 2 | 0 | The big rollers’ breaking caps, where the sea’s own peaks ride their crests. |
| Lull foam | `foamLull` | 0 | 2 | 1 | Foam that stays behind the crests: trails, old foam and spume. 0 clears the water between crests. |
| Fold wash | `fp_foldWash` | 0 | 2 | 1 | The soft, milky wash where the small waves fold. |
| Old foam | `fp_oldFoam` | 0 | 2 | 1 | The soft foam the folds leave behind, from the foam memory (2.6 m pixels). |
| Field foam | `fp_fieldFoam` | 0 | 2 | 1 | The foam the simulation lays where crests break. It needs Foam simulation on Field or Fluid. |
| Spume | `fp_spume` | 0 | 2 | 0 | Long streaks the wind tears off. It needs Weather above 0.75. |
| Lace holes | `fp_laceHoles` | 0 | 1 | 0 | Dark water holes that break the near foam into a net. Not a source: it takes foam away. |
| Milky veil | `fp_veil` | 0 | 2 | 1 | The pale tint under the surface round any foam. Not foam itself. |
| Foam detail | `foamLod` | 0.25× | 3× | 1× | How far the foam keeps its detail. 2 reaches twice as far; 0.5 is half as far and cheaper. |
| Spindrift | `spray` | Off | On | On | Breaking crests near the eye throw spray, and a gale tears spindrift off them. |
| Foam model | `sim` | Analytic | Fluid | Analytic | How the roller foam is made. |
| Surface drift | `drift` | 0× | 3× | 1× | How fast the surface carries the foam down the wind, as a multiple of the weather’s own. |
| Field size | `simSize` | 48 m | 384 m | 96 m | The side of the finest square round the eye. Two wider squares, four times each, reach further out. |
| Field grid | `simCells` | 256 cells | 1024 cells | 512 cells | Cells along one side of every square. More cells make finer foam and cost more. |
| Field foam life | `simLife` | 1 s | 20 s | 4 s | How long the foam takes to fade: the length of a trail. |
| Fluid domain | `domain` | 64 m | 1024 m | 512 m | The square of sea the fluid covers, round the rig. Smaller is finer water. |
| Fluid grid | `grid` | 256 cells | 1024 cells | 768 cells | Cells along one side of the fluid. Each doubling costs four times as much. |
| Pressure steps | `jacobi` | 4 | 40 | 16 | Pressure solver steps each frame. More keeps the flow clean round the legs, and costs more. |
| Vorticity | `eps` | 0 | 6 | 2 | Vorticity confinement: how hard the eddies are kept spinning. 0 is smooth flow, high is churned. |
| Fluid foam life | `life` | 2 s | 40 s | 10 s | How long the foam takes to fade. |
| Palette | `palette` | Lab | Tropical | Lab | The sea’s colours: deep water and the light through the waves. |
| Water brightness | `deep` | 0.3× | 3× | 1× | How bright the water is under the surface: low is ink, high is a lagoon. |
| Clear sky | `clear` | 0 % | 100 % | 0 % | Clears the cloud: 1 is a blue sky, 0 is the weather’s own cover. |
| Sea mesh | `mesh` | Disc | Square | Disc | The shape of the sea’s mesh. |
| Earth curvature | `curve` | Off | On | Off | Drops the far water by the earth’s curve, so the horizon sits below the eye. |

### Caustics

Card: [`shaderbench/?m=caustics`](../../shaderbench/?m=caustics). Files: `shared/caustics.js`.
Scene: Tiled basin.
Role: Part. Systems: none.
Takes: `key`.
Works with: Water.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Slope gain | `gain` | 0 | 4 | 1 | Scales the slope of the water before the light bends; 0 is flat water with even light. |
| Index of refraction | `ior` | 1 | 2 | 1.333 | How much the water bends light; water is 1.333, and 1 does not bend it. |
| Dispersion | `disp` | 0 | 0.1 | 0.025 | Bends blue more than red, so bright lines get colour fringes; real water is near 0.003. |
| Contrast | `contrast` | 0.5 | 3 | 1.5 | The exponent on the light; above 1, bright lines sharpen and the shade deepens. |
| Peak limit | `cap` | 1× | 64× | 18× | The brightest that a line can get, against flat water. |

### Pollen film

Card: [`shaderbench/?m=pollen`](../../shaderbench/?m=pollen). Files: `shared/pollen-tsl.js`, `shared/pollen.js`.
Backends: WebGPU `pollen-tsl.js`, WebGL2 `pollen.js`.
Scene: Still pond.
Role: Part. Systems: none.
Takes: `dt`.
Works with: Water, Leaf litter, Caustics.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Cover | `cover` | 0 % | 100 % | 50 % | How much of the water lies under the film. |
| Patch size | `patch` | 0.05 | 1 | 0.35 | The size of the patches, in units of the scene. |
| Grain size | `grain` | 0.001 | 0.03 | 0.004 | The size of the specks, in units of the scene. |
| Opacity | `opacity` | 0 % | 100 % | 80 % | How much a speck hides the water under it. |
| Flow | `carry` | 0× | 2× | 0.35× | How far moving water carries the film. |
| Recovery | `heal` | 0.02 /s | 1 /s | 0.18 /s | How fast the film closes a hole and drifts back, per second. |

### Wet ground

Card: [`shaderbench/?m=wetground`](../../shaderbench/?m=wetground). Files: `shared/wetground.js`.
Scene: Night street.
Role: Part. Systems: Sky and weather.
Takes: `wet`, `rain`, `time`.
Works with: Weather, World precipitation, Water.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Puddles | `puddles` | 0 % | 100 % | 50 % | How much of the ground lies under water in heavy rain. |
| Darkening | `dark` | 0 % | 100 % | 50 % | How much darker a wet surface is. |
| Film roughness | `film` | 0.05 | 1 | 0.3 | Low is a smooth film that mirrors clearly. |
| Puddle roughness | `still` | 0 | 0.6 | 0.16 | Low is still, clean water; high blurs the reflection in a puddle. |
| Rain rings | `rings` | 0 % | 100 % | 100 % | The rings that drops make in the puddles. |
| Light streaks | `streak` | 0 % | 100 % | 30 % | How far a light stretches towards the viewer. |
| Mirror | `mirror` | 0× | 2× | 1× | How bright the reflections on the ground are. |

## Fire and smoke

### Smoke

Card: [`shaderbench/?m=smoke`](../../shaderbench/?m=smoke). Files: `shared/smoke.js`.
Scene: Albedo.
Role: Part. Systems: none.
Works with: Explosion.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Absorption | `absorb` | 0 | 4 | 2 | How strongly the smoke blocks light. |
| Ambient light | `ambient` | 0 | 1 | 0.5 | The floor of light in the shade. |
| Powder effect | `powder` | 0 | 1 | 0.59 | Darker thin edges toward the light. |
| Multi-scatter | `multi` | 0 | 1 | 1 | Light that bounces inside the smoke. |
| Phase g | `g` | -0.9 | 0.95 | 0.55 | Above 0 glows toward the light; below 0, away. |

### Fluid 3D

Card: [`shaderbench/?m=fluid3d`](../../shaderbench/?m=fluid3d). Files: `shared/fluid3d-tsl.js`, `shared/fluid3d.js`.
Backends: WebGPU `fluid3d-tsl.js`, WebGL2 `fluid3d.js`.
Scene: Gas box.
Role: Part. Systems: none.
Works with: Billows, Explosion.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Buoyancy | `buoyancy` | -10 | 30 | 2.4 | Lift per unit of heat. |
| Dye weight | `weight` | -5 | 5 | -0.6 | Pull per unit of dye. Below 0 the dye lifts. |
| Turbulence | `turbulence` | 0 | 120 | 40 | Strength of the drifting noise force. |
| Turbulence frequency | `turbFreq` | 0.05 | 6 | 0.3 | Noise cells per world unit. |
| Vorticity confinement | `vorticity` | 0 | 60 | 24 | Winds small curls back up. |
| Velocity damping | `damping` | 0 /s | 3 /s | 0.5 /s | Share of the velocity lost each second. |
| Pressure iterations | `pressure` | 2 | 60 | 20 | Jacobi passes a step. More keeps the gas from squashing. |

### Billows

Card: [`shaderbench/?m=billows`](../../shaderbench/?m=billows). Files: `shared/billows-tsl.js`, `shared/billows.js`.
Backends: WebGPU `billows-tsl.js`, WebGL2 `billows.js`.
Scene: Smoke column.
Role: Effect. Systems: Smoke, gas and fire.
Takes: `key`, `keyColour`, `ambient`.
Works with: Fluid 3D, Volume noise, Explosion.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Billow size | `lobe` | 8 units | 45 units | 21.4 units | Size of the billow pattern. Four lobes fill it. |
| Billow depth | `depth` | 0 | 1.4 | 0.85 | How deep the creases cut into the smoke. |
| Detail | `fine` | 0 | 1 | 0.3 | Small lobes on the big ones. |
| Fine detail | `micro` | 0 | 1 | 0 | Lobes on the small lobes, for close views. |
| Billow lifetime | `life` | 6 s | 60 s | 18 s | How long a lobe rides the gas before a new one replaces it. |
| Thin smoke fade | `fade` | 0 | 1 | 0 | Lets thin smoke fade out softly, not break up. |

### Explosion

Card: [`shaderbench/?m=explosion`](../../shaderbench/?m=explosion). Files: `shared/explosion-tsl.js`, `shared/explosion.js`.
Backends: WebGPU `explosion-tsl.js`, WebGL2 `explosion.js`.
Scene: Dry plain.
Role: Bundle. Systems: Smoke, gas and fire.
Takes: `key`, `keyColour`, `ambient`, `wind`.
Works with: Fluid 3D, Billows, Smoke.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Billow size | `lobe` | 8 units | 45 units | 21.4 units | Size of the billow pattern. Four lobes fill it. |
| Billow depth | `depth` | 0 | 1.4 | 0.85 | How deep the creases cut into the smoke. |
| Detail | `fine` | 0 | 1 | 0.3 | Small lobes on the big ones. |
| Fine detail | `micro` | 0 | 1 | 0 | Lobes on the small lobes, for close views. |
| Billow lifetime | `life` | 6 s | 60 s | 18 s | How long a lobe rides the gas before a new one replaces it. |
| Thin smoke fade | `fade` | 0 | 1 | 0 | Lets thin smoke fade out softly, not break up. |
| Thermal expansion | `swell` | 0 | 0.12 | 0.03 | How fast hot smoke grows as it mixes with cold air. |
| Buoyancy | `buoyancy` | 0 | 40 | 8 | Lift per unit of heat. |
| Turbulence | `turbulence` | 0 | 300 | 60 | Strength of the drifting noise force. |
| Vorticity confinement | `vorticity` | 0 | 8 | 1.6 | Winds small curls back up. |
| Cooling rate | `cooling` | 0 /s | 0.5 /s | 0.11 /s | Share of the heat lost each second. |
| Fallout rate | `fallout` | 0 /s | 0.1 /s | 0.006 /s | Share of the smoke that falls out each second. |
| Smoke weight | `weight` | -2 | 14 | 0.4 | Pull per unit of smoke. High is water, which falls back. |
| Stabilisation height | `ceiling` | 0 units | 80 units | 0 units | Where the cloud stops rising and spreads. 0 is no limit. |
| Stabilisation strength | `lid` | 0 | 1 | 1 | How hard the rise stops there. Low lets the top go on climbing. |
| Latent heat | `boil` | 0 | 1.5 | 0 | Heat that freezing water gives off in the cap. It pushes up new towers. |
| Humidity | `moist` | 0 | 1 | 0 | Lifted damp air turns to rings and caps of white mist. |
| Extinction | `extinction` | 0.2 | 4 | 1.8 | How fast smoke blocks light, per unit. |
| Albedo | `albedo` | 0.1 | 1.2 | 0.55 | Low is black ash. High is white steam. |
| Dust albedo | `dust` | 0 | 1.5 | 1 | How bright the dust from the ground is. |
| Nitrogen dioxide | `nitro` | 0 | 1 | 0 | Brown gas in the hot part of a nuclear cloud. |
| Flame emission | `flame` | 0 | 4 | 1 | Light that the hot gas gives off. |
| Flame threshold | `flameAt` | 0 | 6 | 2.5 | Heat at which the gas starts to glow. |
| Flame detail | `tongue` | 0 | 1 | 0 | Breaks the fire into bright sheets with soot between. |
| Flash intensity | `flash` | 0 | 2 | 1 | The first burst of light. |
| Shock wave | `shock` | 0 | 2 | 0 | The pressure front and the ring of dust it lifts. |

### Surge

Card: [`shaderbench/?m=surge`](../../shaderbench/?m=surge). Files: `shared/surge-tsl.js`, `shared/surge.js`.
Backends: WebGPU `surge-tsl.js`, WebGL2 `surge.js`.
Scene: Mountain.
Role: Effect. Systems: none.
Takes: `key`, `keyColour`, `ambient`, `time`.
Works with: Daytime, Explosion, Volume noise.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Top speed | `speed` | 10 m/s | 150 m/s | 90 m/s | The fastest that the front runs, on a steep and open slope. |
| Release height | `release` | 0 m | 1500 m | 300 m | How high the cloud falls from before it runs. More carries it over ridges. |
| Friction | `friction` | 0.05 | 0.6 | 0.24 | Height lost per metre run. More stops the cloud sooner. |
| Front lobes | `ragged` | 0 m | 500 m | 170 m | How far tongues of the front run ahead of the rest. |
| Cloud height | `height` | 20 m | 800 m | 260 m | How high the head of the cloud stands. |
| Billow size | `lobe` | 20 m | 400 m | 130 m | The width of one billow. |
| Billow depth | `depth` | 0 | 1.6 | 0.95 | How deep the creases cut into the cloud. |
| Detail | `fine` | 0 | 1 | 0.5 | Small billows on the big ones. |
| Overhang | `overhang` | 0 % | 100 % | 60 % | How far the nose leans out over the ground ahead. |
| Roll | `roll` | 0 | 3 | 0.55 | How fast the billows ride along with the front. 0 leaves them behind. |
| Rise speed | `rise` | 0 m/s | 25 m/s | 7 m/s | How fast the billows climb behind the front. |
| Growth | `growth` | 0× | 3× | 1.1× | How much taller the cloud grows in its first minute. |
| Settling time | `life` | 15 s | 400 s | 110 s | How long the cloud stands at one place before it thins out. |
| Density | `density` | 0.4 % per m | 8 % per m | 3 % per m | How fast the cloud blocks light. |
| Colour | `colour` | Ash | Dust | Ash | What the cloud is made of. |

### Fire

Card: [`shaderbench/?m=fire`](../../shaderbench/?m=fire). Files: `shared/fire.js`.
Scene: Burner.
Role: Effect. Systems: Smoke, gas and fire.
Takes: `wind`.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Temperature | `emitTemperature` | 0 | 12 | 5.5 | Heat fed in at the burner: a taller, brighter flame. |
| Smoke emission | `emitDensity` | 0 | 16 | 7 | Smoke fed in at the burner. |
| Buoyancy | `buoyancy` | 0 | 8 | 3 | How hard hot gas rises. |
| Smoke weight | `weight` | 0 | 1 | 0.15 | How far smoke drags the gas down. |
| Turbulence | `turbulence` | 0 | 10 | 3.2 | How much noise stirs the gas. |
| Vorticity | `vorticity` | 0 | 10 | 3 | How hard the eddies are kept spinning. |
| Swirl | `swirl` | 0 | 4 | 0 | Turns the column round its own axis. |
| Cooling | `cooling` | 0 /s | 3 /s | 0.77 /s | The share of heat lost each second. |
| Smoke dissipation | `dissipation` | 0 /s | 2 /s | 0.42 /s | The share of smoke lost each second. |
| Velocity damping | `velDamping` | 0 /s | 2 /s | 0.25 /s | The share of speed lost each second. |
| Intensity | `intensity` | 0 | 100 | 40 | How bright the flame glows. |
| Glow radius | `glowSpread` | 1 | 10 | 5 | How wide the glow is. Lower is wider. |
| Shadow absorption | `shadowAbsorption` | 0 | 6 | 2 | How much the smoke shades itself. |
| Ambient light | `shadowAmbient` | 0 | 1 | 0.5 | The floor of light in the shade. |
| Phase g | `asymmetry` | -0.9 | 0.9 | 0 | Above 0 glows toward the light; below 0, away. |
| Powder effect | `powder` | 0 | 1 | 0.59 | Darker thin edges toward the light. |
| Multi-scatter | `multiScattering` | 0 | 1 | 1 | Light that bounces inside the smoke. |
| March steps | `steps` | 8 | 48 | 22 | Samples along each ray. Fewer is faster and grainier. |

### Jet exhaust

Card: [`shaderbench/?m=jet`](../../shaderbench/?m=jet). Files: `shared/jet.js`.
Scene: Jet hover.
Role: Effect. Systems: Smoke, gas and fire.
Takes: `wind`.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Throttle | `thr` | 0 % | 100 % | 45 % | Engine power. 45 % is the toy’s hover. The engine spools up in about 0.4 s and down in about 0.8 s. |
| Length | `len` | 0.5 m | 10 m | 3 m | How far the jet drives the gas before it runs free. |
| Nozzle radius | `r0` | 0.1 m | 1 m | 0.53 m | Sets the width of the hot core. |
| Spread | `spread` | 0 % | 50 % | 0 % | How fast the jet widens down its length. |
| Tail falloff | `feather` | 0 % | 100 % | 100 % | How softly the flame ends: long fades early, short holds, then cuts. |
| Intensity | `bright` | 0 | 10 | 1 | How bright the flame glows. |
| Heat | `heat` | 0 | 10 | 1 | Heat fed into the jet’s core: a hotter, longer flame. |
| Flow speed | `speed` | 0 | 6 | 6 | How fast the gas leaves the nozzle. Past 40 m/s it is held, or the gas breaks into puffs. |
| Turbulence | `turb` | 0 | 6 | 0.5 | How much the gas stirs. |
| Shock diamonds | `dia` | 0 | 20 | 5 | Bright cells on the jet’s axis, where the exhaust is faster than sound. |
| Soot density | `sAmount` | 0 | 10 | 1.4 | Soot made in the jet: the flame cools to it on the way down. |
| Soot absorption | `sDark` | 0 | 4 | 0.4 | From pale steam to black soot; darker soot also hides more of what lies behind it. |
| Soot lifetime | `sLife` | 0.1 s | 10 s | 4.2 s | About how long soot lasts before it thins away. |
| Time scale | `sSpeed` | 0.1× | 4× | 1.45× | The gas’s own clock: under 1 it rolls slower, over 1 faster. |
| Lamp light | `sLit` | 0 | 10 | 1 | How much the lamp under the nozzle lights the soot. |
| Soot emission | `sGlow` | 0 | 10 | 4.3 | How much young, hot gas glows. |
| Gas brightness | `gasK` | 0 | 6 | 1 | How bright the gas draws over the scene. |
| Gas blur | `gasBlur` | 0 | 8 | 1 | Softens the gas, which draws at half size. |
| Smoke occlusion | `occK` | 0 | 10 | 1 | How much smoke dims what lies behind it. |
| Haze density | `heatK` | 0 | 10 | 5.65 | How much the jet’s heat makes the air shimmer. |
| Refraction strength | `bendK` | 0 | 12 | 2.75 | How far the shimmer bends what lies behind it. |
| Refraction limit | `capK` | 0.1 | 20 | 20 | The most it may bend, so a long path through hot gas never tears the picture. |
| Haze blur | `heatBlur` | 0.5 | 8 | 0.9 | Softens the shimmer. Under 0.5 it turns to grain. |
| Haze speed | `hFlow` | 0 | 3 | 1 | How fast the shimmer rides the gas. 0: it stands still and only flickers. |
| Haze cell size | `shimSize` | 0.1 | 10 | 0.1 | The size of the shimmer’s cells. |
| Flute depth | `flute` | 0 | 5 | 3.2 | Ribs in the hot core: it bends like fluted glass. |
| Flute width | `fluteW` | 0.3 | 4 | 1 | How wide each rib is. |
| Flute length | `fluteLen` | 0.1 | 1 | 0.65 | How far down the jet the ribs reach. |

## Glass

### Pane drops

Card: [`shaderbench/?m=glass`](../../shaderbench/?m=glass). Files: `shared/wetglass-tsl.js`, `shared/wetglass-sim.js`, `shared/glassrain.js`.
Backends: WebGPU `wetglass-tsl.js`, WebGL2 `wetglass-sim.js`.
Scene: Albedo.
Role: Part. Systems: Sky and weather, Wet pane.
Takes: `paneRain`, `paneWet`, `paneMist`, `dt`, `wind`, `paneSpeed`, `paneWet`, `paneMist`, `paneSpeed`, `dt`.
Works with: Weather.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Drop amount | `wet` | 0 | 1.4 | 1 | How many beads and runs the pane holds. |
| Large-drop cull | `strip` | 0 | 1 | 1 | Thins out the big beads. |
| Drop density | `dens` | 0 | 2 | 1 | Thins out all beads. |
| Trail length | `tl0` | 0 | 4 | 1 | How long the wet trail behind a run is. |
| Stick-slip | `stick` | 0 | 1 | 0 | How much a run clings before it slips; 0 slides freely. |
| Flow distance | `flow` | 0 | 200 | 0 | How far the runs have moved; it grows as time runs. |
| Flow direction x | `mx` | -1 | 1 | 0 | Slants the runs sideways. |
| Flow direction y | `my` | -1 | 0 | -1 | Pulls the runs down; -1 is straight down. |
| Condensation | `fog` | 0 % | 100 % | 0 % | Mist over the glass, from clear to fogged up. |
| Condensation edge | `grow` | 0 % | 100 % | 0 % | Mist that grows in from the edge of the pane. |
| Drop scale | `scale` | 0.1 | 2 | 0.45 | Lower makes bigger drops. |
| Rain | `simRain` | 0× | 2× | 1× | How fast drops land; 1 is steady rain. |
| Condensation | `simMist` | 0× | 2× | 1× | How much fine spray lands; 1 is steady rain. |
| Wind | `simWind` | 0 | 1 | 0 | Wind across the pane: 0 is still air, 1 is a side window at speed. |
| Wind direction | `simDir` | -180° | 180° | 0° | Where the air blows: 0 is toward the right, 90 is down, -90 is up. |
| Resistance | `simRes` | 0 | 2 | 1 | How much the glass grips: clean lanes, greasy smears and dirty specks. |
| Trails | `simTrail` | 0 | 2 | 1 | How much a run lowers the grip, and how much later drops follow it. |
| Trail forking | `simFork` | 0 | 2 | 1 | How often a drop splits on grippy glass; more wind, wider splits. |

## Matter

### Volume noise

Card: [`shaderbench/?m=noise`](../../shaderbench/?m=noise). Files: `shared/volnoise-tsl.js`, `shared/volnoise.js`.
Backends: WebGPU `volnoise-tsl.js`, WebGL2 `volnoise.js`.
Scene: Noise slice.
Role: Part. Systems: none.
Works with: Cloud deck, Billows.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Texture size | `size` | 32³ | 128³ | 64³ | Texels on each edge of the cube; a larger cube is finer and costs more memory. |

### Vehicles

Card: [`shaderbench/?m=vehicles`](../../shaderbench/?m=vehicles). Files: `shared/vehicles/mirror-tsl.js`, `shared/vehicles/index.js`, `shared/vehicles/cars-tsl.js`, `shared/vehicles/trace-tsl.js`.
Backends: WebGPU `vehicles/mirror-tsl.js`, WebGL2 `vehicles/index.js`.
Scene: Plain floor.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Mirror | `mirror` | 0 | 2 | 0.45 | How strongly paint, glass and metal mirror the place around them. |
| Traced reflections | `trace` | 0 | 1 | 0 | How much paint, glass and metal mirror the real place. 0 is the plain room. The toy must trace the rays. |
| Reflection resolution | `rays` | 0.1 | 1 | 0.4 | The size of the picture that holds the traced reflections, as a share of the frame. |
| Light inside | `inside` | 0 | 2 | 0.55 | How bright the seats and walls are inside a bus or a train. |
| Lamps | `lamps` | 0 | 6 | 2.4 | How bright the head lamps, tail lamps and signs are. |
| Headlamp beams | `beam` | 0 | 3 | 1 | How brightly the headlamps light the road at night. The toy must place the beams. |
| Glass | `glass` | 0 | 1 | 0.4 | How dark the windows of a bus or a train are. 0 is clear. |
| Window tint | `tint` | 0 | 1 | 0 | How much darker the side and rear windows are than the windscreen. 1 is black. |
| Bounce (a second) | `rate` | 0.6 | 3 | 1.2 | How often a car body swings on its springs in one second. |
| Damper | `damp` | 0.05 | 1 | 0.28 | How fast a swing stops. 1 stops it at once. |
| Weight height (m) | `high` | 0.2 | 1.2 | 0.6 | The height of a car's weight. A high weight leans and dives more. |
| Bounce (a second) | `busRate` | 0.6 | 3 | 0.85 | How often a bus body swings on its springs in one second. |
| Damper | `busDamp` | 0.05 | 1 | 0.3 | How fast a bus stops its swing. 1 stops it at once. |
| Weight height (m) | `busHigh` | 0.2 | 2 | 1 | The height of a bus's weight. A high weight leans and dives more. |

### Compact sedan

Card: [`shaderbench/?m=compact`](../../shaderbench/?m=compact). Files: `shared/vehicles/compact-tsl.js`.
Backends: WebGPU `vehicles/compact-tsl.js`, WebGL2 `vehicles/compact-tsl.js`.
Scene: Lane.
Role: Bundle. Systems: none.
Takes: `lamps`.
Works with: Vehicles, Reflection probe, Daytime, Surfaces.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Clear coat | `coat` | 0 % | 100 % | 45 % | How strongly the clear coat over the paint shines. |
| Coat roughness | `haze` | 0 | 0.6 | 0.14 | How blurred the shine is. 0 is a new coat. |
| Metallic | `metal` | 0 % | 100 % | 100 % | How much metal flake the paint holds. 0 is a plain colour. |
| Flake roughness | `soft` | 0.18 | 0.8 | 0.37 | How wide the light spreads in the metal flakes. |
| Glass reflection | `paneShine` | 0× | 5× | 2.2× | How strongly the windows mirror. 1 is one face of a pane. |
| Glass metallic | `paneMetal` | 0 % | 100 % | 0 % | Turns the windows into dark mirrors. |
| Glass roughness | `paneSoft` | 0 | 0.6 | 0.1 | How blurred the reflection in the windows is. |
| Glass opacity | `paneDark` | 0 % | 100 % | 30 % | How much the windows hide the cabin. |
| Wear | `wear` | 0 % | 100 % | 100 % | Dust, rust and oil below the car, and worn patches in the cabin. |
| Headlamps | `lamps` | 0 % | 100 % | 0 % | How bright the headlamps and the tail lamps burn. |
| Stop lamps | `brake` | Off | On | Off | The red lamps of the brakes. |
| Indicators | `signal` | Off | Both | Off | The amber lamps that blink. |
| Reversing lamps | `reverse` | Off | On | Off | The white lamps beside the number plate. |

### Cutaway

Card: [`shaderbench/?m=cutaway`](../../shaderbench/?m=cutaway). Files: `shared/diorama/cut.js`.
Scene: Cut-open block.
Role: Part. Systems: none.
Works with: Block surfaces, Block light, Vehicles.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Opening time | `time` | 0.1 s | 3 s | 0.6 s | How long a wall takes to sink or to rise. |
| Opening angle | `angle` | 0° | 40° | 14° | How far past a wall's edge the camera turns before the wall sinks. |

### Block surfaces

Card: [`shaderbench/?m=blockskin`](../../shaderbench/?m=blockskin). Files: `shared/diorama/skin.js`.
Scene: Cut-open block.
Role: Part. Systems: none.
Takes: `wet`, `rain`, `time`, `lamps`.
Works with: Wet ground.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Detail | `detail` | 0 % | 100 % | 100 % | How much of each surface shows; 0 is one plain tone. |
| Relief | `relief` | 0× | 3× | 0.8× | How deep the joints, the grit and the grain look. |
| Sky reflection | `shine` | 0× | 3× | 0.7× | How strongly metal and glass mirror the sky. |
| Window light | `glow` | 0× | 4× | 0.35× | How bright the lit windows are when the lamps are on. |

### Surfaces

Card: [`shaderbench/?m=surfaces`](../../shaderbench/?m=surfaces). Files: `shared/surfaces.js`.
Scene: Sample.
Role: Part. Systems: none.
Takes: `wet`, `key`.
Works with: Daytime, Wet ground, Screen-space GI and reflections.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Relief | `relief` | 0× | 3× | 1× | How deep joints, grain and stones look. |
| Wear | `wear` | 0× | 2× | 1× | Dirt, stains, chips and faded paint. |
| Cracks | `cracks` | 0 % | 100 % | 100 % | How much of the cracks in old asphalt shows. |
| Fade | `fade` | 0 % | 100 % | 0 % | The age of the asphalt. 0 is fresh and black, 1 is pale grey with a net of cracks. |
| Standing water | `pools` | 0 % | 100 % | 50 % | How far rain fills the low middle of the asphalt. 0 is dry. |
| Lit windows | `lit` | 0× | 12× | 1× | The number of tower windows with light. 1 is early evening. |
| Light size | `glint` | 0.3× | 1.5× | 0.65× | How much of a tower window its light fills. 1 is the whole pane. |
| Light blur | `haze` | 0 % | 100 % | 60 % | How soft the edge of each window light is. |
| Leaf rim | `leafRim` | 0× | 3× | 1× | Brightens leaf edges when the light is behind them. |
| Leaf density | `leafDensity` | 0 % | 100 % | 55 % | Keeps more of each leaf at a distance and closes small gaps. |
| Crown shade | `leafCrown` | 0 % | 100 % | 80 % | Shades the cards of a tree as one round crown. 0 shades each card alone. |

### Photon2D

Card: [`shaderbench/?m=photon2d`](../../shaderbench/?m=photon2d). Files: `shared/photon2d.js`.
Scene: Optics table.
Role: Effect. Systems: none.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Cells per wave | `cellsPerWave` | 4 | 16 | 8 | Grid cells per wavelength; more cells make longer waves. |
| Averaging steps | `average` | 20 | 400 | 80 | Steps in the running mean of the light; more is smoother and slower. |
| Warm-up time | `warm` | 0.5× | 3× | 1.75× | How many grid crossings the wave runs before the average starts. |
| Absorbing edge | `sponge` | 8 cells | 96 cells | 48 cells | Width of the soft edge that stops reflections. |
| Exposure | `exposure` | 0.2× | 6× | 1.6× | Brightness of the colour image. |
| Picture | `view` | Colour | Faint light | Colour | How the light is drawn. |
| Wave overlay | `live` | 0× | 1.5× | 0.3× | Strength of the moving wave over the glow while it runs. |
| Field view | `show` | Glow | Crests | Glow | Shows the averaged glow or the moving wave. |
| Pulsed source | `pulse` | Steady | Pulsed | Steady | A steady beam or short pulses. |
| Pulse length | `pulseLen` | 1 waves | 12 waves | 3 waves | How long one pulse lasts. |
| Polarisation | `pol` | Upright | Flat | Upright | The direction in which the light vibrates. |

### Leaf litter

Card: [`shaderbench/?m=litter`](../../shaderbench/?m=litter). Files: `shared/litter-tsl.js`, `shared/litter.js`.
Backends: WebGPU `litter-tsl.js`, WebGL2 `litter.js`.
Scene: Stone slab.
Role: Part. Systems: none.
Takes: `wet`, `key`.
Works with: Weather, Daytime, Caustics, Wet ground.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Curl | `curl` | 0 % | 100 % | 45 % | Lifts the long edges of a leaf, as it does when it dries. |
| Bend | `bend` | 0 % | 100 % | 35 % | Lifts the tip and the stalk of a leaf. |
| Edge ripple | `ripple` | 0 % | 100 % | 35 % | Waves along the edge of a leaf. |
| Vein relief | `veins` | 0 % | 100 % | 50 % | How deep the veins lie, and how far the blade swells between them. |
| Roughness | `rough` | 0.15 | 1 | 0.5 | Low is a waxy leaf with a clear shine; high is dull and dry. |
| Transmission | `thin` | 0 % | 100 % | 60 % | How much light comes through a leaf from behind. |
| Wetness | `wet` | 0 % | 100 % | 0 % | A film of water: darker colour and a sharp shine. |
| Water beads | `beads` | 0 % | 100 % | 50 % | How many drops stand on a wet leaf; they need some wetness. |
| Autumn colour | `age` | 0 % | 100 % | 45 % | 0 is fresh green, 1 is dry brown. |
| Variation | `vary` | 0 % | 100 % | 70 % | How far the colour differs from leaf to leaf. |
| Blemishes | `spots` | 0 % | 100 % | 40 % | Brown spots and dry edges. |

### Opal

Card: [`shaderbench/?m=opal`](../../shaderbench/?m=opal). Files: `shared/opal.js`.
Scene: Cabochon.
Role: Part. Systems: none.
Takes: `key`.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Play of colour | `play` | 0× | 2.5× | 1× | How bright the flashing domains are. |
| Pinfire | `pin` | 0× | 2.5× | 1× | The small bright points. |
| Flash width | `width` | 0.3× | 2.5× | 1× | How wide a flash is; wide flashes show more of a domain at once. |
| Domain size | `cell` | 1× | 3× | 1× | The size of the domains; large cells make a honeycomb. |
| Domain warp | `warp` | 0× | 2× | 1× | How far the domain borders wander. |
| Domain borders | `edge` | 0.2× | 3× | 1× | How wide the dull border between domains is. |
| Transparency | `trans` | 30 % | 100 % | 68 % | How much light passes each colour layer; low hides the deep layers. |
| Body R | `bodyR` | 0 | 1 | 0.011 | The red of the stone’s body. |
| Body G | `bodyG` | 0 | 1 | 0.014 | The green of the stone’s body. |
| Body B | `bodyB` | 0 | 1 | 0.024 | The blue of the stone’s body. |
| Crown haze | `milk` | 0× | 3× | 1× | The blue haze in the crown. |
| Vein coverage | `vein` | 0 % | 100 % | 0 % | Above 0 the opal shows only in veins; the rest is ironstone. |
| Ironstone | `iron` | 0× | 3× | 1× | How bright the ironstone between the veins is. |
| Red share | `red` | 0 % | 100 % | 34 % | The share of domains that flash red. |
| Green share | `green` | 0 % | 100 % | 40 % | The share of domains that flash green; blue fills the rest. |
| Potch share | `dead` | 0 % | 80 % | 16 % | The share of domains with no order, which do not flash. |

## Systems

### Sky and weather

Card: [`shaderbench/?m=skyweather`](../../shaderbench/?m=skyweather). Files: `shared/system-skyweather.js`.
Scene: Albedo.
Role: System. Systems: Sky and weather.
Takes: `cover`, `time`, `cloudTravel`, `cloudLight`, `storm`, `dt`, `wind`, `rain`, `paneRain`, `paneMist`, `wet`, `key`, `keyColour`, `ambient`.
Gives: `cover`, `time`, `cloudTravel`, `cloudLight`, `storm`, `dt`, `wind`, `rain`, `paneRain`, `paneMist`, `wet`, `key`, `keyColour`, `ambient`.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Storm | `storm` | 0 % | 100 % | 20 % | Wind, cloud and rain or snow, as one value. |
| Fog | `fog` | 0 % | 100 % | 0 % | Fog thickens the air and stills the wind. |
| Playback | `sequence` | Off | Pause | Off | Visit both skies and return to Storm and Fog. Off rewinds. |
| First sky | `firstSky` | Clear | Downpour | Clouds | First target for Storm and Fog. Manual settings stay fixed. |
| Second sky | `secondSky` | Clear | Downpour | Rain | Last target before the starting sky returns. |
| Fade time | `fadeTime` | 1 s | 120 s | 7 s | Time to move from one sky to the next. |
| Hold time | `holdTime` | 0 s | 120 s | 3 s | Time at each sky before the next change. |
| Wind speed | `speed` | 0 m/s | 40 m/s | 0 m/s | Mean wind near the ground. |
| Direction | `bearing` | 0° | 360° | 110° | Downwind, clockwise from north. |
| Gust strength | `gustStrength` | 0 % | 100 % | 35 % | How much the wind varies. Zero holds it steady. |
| Gust frequency | `gustRate` | 0.1× | 5× | 1× | How fast gusts come and go. |
| Cloud speed | `upper` | 0 m/s | 80 m/s | 14 m/s | Wind at the low cloud layer. |
| Haze | `hazeLevel` | 0 % | 100 % | 25 % | How much haze scatters the light. |
| Fog density | `mist` | 0 /km | 50 /km | 0 /km | Ground density. Visibility in km is about 3 divided by this number. |
| Fog height | `height` | 1 m | 500 m | 200 m | Height where fog density falls to 37 % of its ground value. |
| Direct sunlight | `sunShare` | 0 % | 100 % | 100 % | Share of direct light that crosses the fog. |
| Wetness | `wet` | 0 % | 100 % | 0 % | Water on the ground. Auto follows rainfall over time. |
| Wetting time | `wets` | 0.1 s | 120 s | 5 s | Seconds to gain 63 % of the water still to accumulate. |
| Drying time | `dries` | 0.1 s | 300 s | 12 s | Seconds to lose 63 % of the excess water. |
| Cloud cover | `clouddeck_cover` | 0 % | 100 % | 25 % | How much of the sky the low clouds fill: 0 is clear, 1 is overcast. |
| Cloud base | `clouddeck_base` | 0.3 km | 4 km | 1.4 km | Height of the underside before any folds or wall cloud, in km. |
| Cloud top | `clouddeck_top` | 0.8 km | 8 km | 3.6 km | The tallest a cloud can stand, in km. Scattered cloud reaches about half of it. |
| Density | `clouddeck_dens` | 1 /km | 30 /km | 9 /km | Light lost per km of cloud. Low is thin and hazy, high is solid and white. |
| Pattern | `clouddeck_pattern` | 0 | 40 | 1 | Another stretch of the same sky. |
| High cloud | `clouddeck_high` | 0 % | 100 % | 30 % | How much of the sky the thin high sheet fills. It turns red from below after sunset. |
| High cloud height | `clouddeck_sheet` | 5 km | 12 km | 7 km | In km. A higher sheet keeps the sun longer after sunset. |
| Type | `kind` | Auto | Hail | Auto | Auto blends drizzle, rain and downpour as intensity rises. |
| Fall intensity | `amount` | 0 % | 100 % | 0 % | How much rain, snow or ice falls. Zero stops the fall. |
| Fall speed | `precip_fall` | 0 m/s | 14 m/s | 1.1 m/s | How fast the drops fall. |
| Drop radius | `precip_radius` | 0 mm | 4 mm | 1.8 mm | The size of a drop or a flake. |
| Radius variance | `precip_radiusVar` | 0 mm | 4 mm | 1.6 mm | How much the size varies from drop to drop. |
| Drift width | `precip_flutter` | 0 m | 1 m | 0.35 m | How far a flake drifts side to side. |
| Drift rate | `precip_rate` | 0 rad/s | 4 rad/s | 1.3 rad/s | How fast a flake drifts. |
| Drift variance | `precip_rateVar` | 0 rad/s | 4 rad/s | 2.1 rad/s | How much the drift speed varies. |
| Phase g | `precip_lobe` | -0.5 | 0.95 | 0.55 | Above 0, drops shine when the lamp is behind them. |
| Exposure time | `precip_expo` | 0 ms | 100 ms | 17 ms | The length of the streak: how far a drop falls in one exposure. |
| Puddles | `wetground_puddles` | 0 % | 100 % | 50 % | How much of the ground lies under water in heavy rain. |
| Darkening | `wetground_dark` | 0 % | 100 % | 50 % | How much darker a wet surface is. |
| Film roughness | `wetground_film` | 0.05 | 1 | 0.3 | Low is a smooth film that mirrors clearly. |
| Puddle roughness | `wetground_still` | 0 | 0.6 | 0.16 | Low is still, clean water; high blurs the reflection in a puddle. |
| Rain rings | `wetground_rings` | 0 % | 100 % | 100 % | The rings that drops make in the puddles. |
| Swell slope | `water_swell` | 0 | 0.04 | 0.012 | The long waves’ slope. |
| Chop slope | `water_chop` | 0 | 0.4 | 0.16 | The fine waves’ slope. |
| Wave grouping | `water_sets` | 0 | 1 | 0.5 | 0 is even waves; 1 is groups with calm between. |
| Rain ripples | `water_rain` | 0 | 1 | 0 | How hard the rain falls on the water. |
| Ripple size | `water_ringSize` | 0.1× | 3× | 0.6× | 1 makes rings up to 1.4 m wide. |
| Drop amount | `glass_wet` | 0 | 1.4 | 1 | How many beads and runs the pane holds. |
| Large-drop cull | `glass_strip` | 0 | 1 | 1 | Thins out the big beads. |
| Drop density | `glass_dens` | 0 | 2 | 1 | Thins out all beads. |
| Trail length | `glass_tl0` | 0 | 4 | 1 | How long the wet trail behind a run is. |
| Stick-slip | `glass_stick` | 0 | 1 | 0 | How much a run clings before it slips; 0 slides freely. |
| Condensation | `glass_fog` | 0 % | 100 % | 0 % | Mist over the glass, from clear to fogged up. |
| Condensation edge | `glass_grow` | 0 % | 100 % | 0 % | Mist that grows in from the edge of the pane. |
| Drop scale | `glass_scale` | 0.1 | 2 | 0.45 | Lower makes bigger drops. |

### Wet pane

Card: [`shaderbench/?m=wetpane`](../../shaderbench/?m=wetpane). Files: `shared/system-wetpane.js`.
Scene: Albedo.
Role: System. Systems: Wet pane.
Takes: `paneRain`, `paneWet`, `paneMist`, `dt`, `wind`, `paneSpeed`.
Gives: `paneRain`, `paneWet`, `paneMist`, `dt`, `wind`, `paneSpeed`.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Storm | `storm` | 0 % | 100 % | 20 % | Wind, cloud and rain or snow, as one value. |
| Fog | `fog` | 0 % | 100 % | 0 % | Fog thickens the air and stills the wind. |

### Picture chain

Card: [`shaderbench/?m=picture`](../../shaderbench/?m=picture). Files: `shared/system-picture.js`.
Scene: Albedo.
Role: System. Systems: Picture chain.
Takes: `filming`, `exposure`, `key`, `keyColour`, `keyLevel`, `sunShare`.
Gives: `filming`, `exposure`, `key`, `keyColour`, `keyLevel`, `sunShare`.

| Knob | Key | Low | High | Default | Tip |
|---|---|---|---|---|---|
| Storm | `storm` | 0 % | 100 % | 20 % | Wind, cloud and rain or snow, as one value. |
| Fog | `fog` | 0 % | 100 % | 0 % | Fog thickens the air and stills the wind. |
