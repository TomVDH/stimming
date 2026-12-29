# Shared shader library

Status: active · Bean: `stimming-ssrh`

Bean: `stimming-ssrh`. Started 2026-11-09. The library and runner are built; this plan records their contracts and adoption path.

Tom, Train Ride chat, 2026-11-09: "we also need to spin off sub session into REUSABLE shader effects that are shared between several toys; some of these too will be sourced from havoc / buoy business".

## Direction

Tom, 2026-11-10: "we will use bundled shaders to quickly pump out responsive and reactive environments".

- **Bundles, not a parts bin.** Effects that belong together ship as one call. `shared/wetglass.js` is the pattern: drops, runs, fog and scatter.
- **A bundle is a composition, not a claim that its parts are duplicates.** `glassrain.js` provides pane drops/runs; `bokeh.js` provides disc blur; `wetglass.js` composes them into the wet-pane behavior. Keep the parts available where another effect needs only one.
- **Reactive.** Each bundle has a JS driver, so an environment follows one value. `shared/weather.js` maps dry-to-storm onto the glass and the water.
- **Responsive.** `shared/detail.js` joins the site quality (`shared/stim.js`) with a slow-frame watch into one level: High, Standard or Low.
  It gives the pixel ratio, and each bundle maps the level to its budget (`waterDetail`, `wetGlassDetail`). Low trims shader work; Standard and High differ in resolution only.
- **Fast to use.** `shared/environment.js` is the runner. A new raw WebGL2 toy gives one GLSL function for its scene and gets the whole frame.
  `shaderbench/` runs on it: the harbour is one scene, and Open sea is a second one in thirty lines.

## The runner

`shared/environment.js` wires every bundle into one frame, for raw WebGL2.

```js
const env = environment(canvas, { scene: `vec3 envScene(vec2 uv) { ... }` });
env.state.hour = 19.5;        // any value in ENV_DEFAULTS
env.state.on.glass = false;   // switch a bundle off
env.weather(0.7);             // dry (0) to storm (1)
env.touch();                  // after a change
```

| Pass | What runs | Bundles |
|---|---|---|
| Scene | The toy's `envScene()`, then rain or snow in the air | `sky.js`, `water.js`, `glow.js` orbs, `precip.js` |
| Bokeh | Two box steps down, then the disc gather; only with the pane on | `bokeh.js` |
| Pane | The wet glass, then the lens flare on the key light | `wetglass.js`, `flare.js` |
| Bloom | The chain; only with glow on | `glow.js` |
| Last | Bloom add, grade, output | `grade.js`, `output.js` |

- The scene reads `ENV_UNIFORMS` (frame size, time, key light, sky palette, sun, haze, water and detail budgets) and can call every bundle.
- `state.light` is the key light on the frame: it flares, and it lights the rain and the drops.
- The runner owns the loop: it runs only while something moves and the tab shows, and it respects reduced motion.
- `detail.js` sets the pixel ratio and each bundle's budget; `skyAt(hour)` and `weather(k)` drive the values.
- Proof: the lab drew the same eight frozen frames, bit for bit, before and after it moved onto the runner.
- Limits: raw WebGL2 only; one key light; the scene is one full-screen pass. A three.js toy uses the bundles one by one.
- First toy on it: Fog horn (`foghorn/`, bean `stimming-vmu3`), a Lab toy. Its page is the scene, the ship's path, the sound and the bar; the runner does the rest.
- `state.frame = false` takes away the pane's foggy rim, for a view with no window frame in it.
- `textures: { tName: 'file.webp' }` loads pictures for the scene: sRGB, mipmapped, flipped upright. The scene declares `uniform sampler2D tName`. Fog horn draws its ship from two.

## Names and the contract

Use the terms in `docs/standards/shared-fx.md`: a shared module is a file; a shader is GPU code; a part contributes to an effect; a bundle packages cooperating parts behind a useful API; a driver coordinates values; a runner wires effects into a frame.

Do not require one effect to equal one ES module. A useful effect may be one module or a composition of modules. Keep a reusable part separate when it has a real independent caller. `glassrain.js` is a part; `wetglass.js` is the wet-pane bundle built on it and `bokeh.js`.

- It exports GLSL source strings and, where needed, a small JS helper.
- The GLSL is plain functions. It declares no uniforms, no varyings and no `main`.
  The toy passes every value as an argument.
- It uses `texture()`, never `texture2D` or `gl_FragColor`.
  That text compiles in raw WebGL2 (`#version 300 es`) and in a three.js `ShaderMaterial`.
- Every name carries the module's prefix (`gr`, `bk`, `fl`), so two modules never clash.
  A module brings its own hash and noise under that prefix.
- The JS helper imports nothing. No shared module imports three.
- Out of scope: the three TSL toys (`galaxy`, `fire`, `ink`). GLSL strings do not reach them.

One dev page shows and tests every module: `shaderbench/` (noindex). It has two modes.

- **All effects** (the page opens here): one window scene with every shared shader stacked on it, run by `shared/environment.js`.
  The Scene buttons swap the place (Harbour, Open sea); the bundles and the controls stay.
  Each effect has a card: a switch and its sliders. Today: Wet glass, Water, Rain and snow in the air, Sky and haze, Lens flare, Glow, Grade, Output.
  Glass effects stay one group (Tom, 2026-11-10): drops, running drops, fog and scatter go together.
  Look buttons set a whole combination (Everything, Clear, Harbour, Dawn, Drizzle, Storm, Snow, Fogged up). The light is draggable.
  The Weather slider runs `shared/weather.js`: one value, dry to storm, moves the glass and the water together.
  A new module gets a card here first.
- **Check a copy**: A is a toy's own copy; B is the shared module, in raw WebGL2 or in a three.js `ShaderMaterial`.
  The page reads the largest difference between A and B. "Check all copies" tests every copy in both runtimes.

`glasslab/` stays the page that tunes the pane-rain variants against each other.

## First adopter: Train Ride

Tom picked Train Ride (2026-11-10). Its own chat does the move; the library chat does not edit `trainride/`.

| Step | Swap | Look |
|---|---|---|
| 1 | Its drops, runs and fog lines for `wgPane()` (`shared/wetglass.js`) | Same: the lab checks these exact lines, within 1 / 255 |
| 2 | `runFlow` for `wetGlassMotion()` | Same formula |
| 3 | `rung` and `watchdog` for `detail()` (`shared/detail.js`) | Same numbers |
| 4 | The grade's vignette and grain lines for `gdVignette()` and `gdGrain(gdIgn(...))` | Same math |
| 5 | River and lake waves for `wtWavesN()`, rain rings for `wtRingsN()` | Changes the water: Tom decides |
| 6 | A lens flare on the sun or station lamps | New: Tom decides |
| 7 | Sky and haze | Its own look; it stays unless Tom wants the common sky |

Every module compiles together in a three.js `ShaderMaterial`: the lab's check shaders now carry all of them.

## Built

| Module | Date | Proof | Adopted by |
|---|---|---|---|
| `shared/flare.js` (lens flare) | 2026-11-09 | Five copies match within 1 / 255, raw and three.js | Railgun, Ascent, Calaeno, Ten seconds; the runner's toys |
| `flBuoy()` in `shared/flare.js` (the Buoy Business flare) | 2026-11-22 | Matches Havoc's `lensflare.js` and `orbNode` exactly (0 / 255), raw and three.js | None yet |
| `shared/grade.js` (tint, vignette, grain) | 2026-11-10 | Five copies match within 1 / 255 in raw WebGL2. In three.js, three match; see the note | None yet |
| `shared/wetglass.js` (the wet pane in one call) | 2026-11-10 | Matches Train Ride's own lines within 1 / 255 on a frozen frame, raw WebGL2 | None yet |
| `shared/water.js` (swell, chop, wave sets, Fresnel, glitter, rain rings) | 2026-11-10 | Seen in the lab's harbour scene. No copy check: eleven toys have eleven waters | None yet |
| `shared/weather.js` (one value drives glass, water, air, clouds and haze) | 2026-11-10 | The lab's Weather slider | None yet |
| `shared/environment.js` (the runner: every bundle in one frame) | 2026-11-10 | The lab runs on it; eight frozen frames equal the frames before the move; a second scene in thirty lines | None yet |
| `shared/glow.js` (light orbs; a bloom chain for raw WebGL2) | 2026-11-10 | The kit's orb matches exactly (0 / 255). The bloom chain is Lichtenberg's and Dijkstra's lines; it has no pixel check | None yet |
| `shared/precip.js` (rain and snow in the air, on the frame) | 2026-11-10 | Seen in the lab. A new common version: no copy check | None yet |
| Cloud deck in `shared/sky.js` (`skClouds`) | 2026-11-10 | Seen in the lab at dusk and by day. A new common version: no copy check | None yet |
| `shared/output.js` (film curve, soft knee, sRGB, dither) | 2026-11-10 | Lava lamp's curve and Rain on glass's knee and dither match within 1 / 255, raw and three.js | None yet |
| `shared/detail.js` (quality and slow frames give one level) | 2026-11-10 | The lab's Quality row: High, Standard and Low each seen; the stored site quality was put back | None yet |
| `shared/sky.js` (sky by direction, stars, height haze, `skyAt(hour)`) | 2026-11-10 | Stars, Coast and meteor's sky and the kit's haze match exactly (0 / 255), raw and three.js | None yet |

Note on the grade in three.js: `viaduct` and `subway` hash `vUv * uRes`, which turns on the last bit of `vUv`.
The lab's three.js run has another `vUv`, so it draws other grain of the same strength (`subway`: 0.009 % of pixels differ by more than one step; `viaduct`: up to 8.7 %).
Inside a toy the pass keeps its own `vUv`, so the picture does not change.

### Wet glass: how a toy adopts it

`wetglass.js` sits on `glassrain.js` and `bokeh.js`. Paste `GLASS_RAIN`, then `WET_GLASS`.
`wgPane()` makes the drops, the runs and the fog; `wgView()` lights the pane; `wetGlassMotion()` gives `flow` and the run direction.

| Toy | Today | Replace with |
|---|---|---|
| `trainride` | `grBeads`, `grRuns`, `grFog` and the fog and blur lines, by hand | `wgPane()`. Its room reflection and frame shading stay, so it keeps its own view lines or passes them as `veil` |
| `window` | `grBeads`, `grRuns` with its own strip and time | Its numbers differ from Train Ride's; it stays on the parts unless Tom wants one look |
| `rain`, `frietkot`, `motorway` | Own drops, or none | New users: one `wgPane()` and one `wgView()` |

### Water: how a toy adopts it

No toy's water equals the module, so a move changes that toy's look. Tom decides per toy.
`wtWaves()` gives the slope and the roughness; the toy keeps its own colours, mirror and lights.
`wtGlint()` replaces a hand-made glitter path. `swellHeight()` floats a boat on the same swell.
Could adopt: `trainride`, `fireworks`, `launch`, `canal`, `viaduct`, `windfarm`, `meteor`.
`wtRings()` adds rain rings to the slope (a port of Buoy Business; `canal` has its own).
Not in this cut: Buoy Business moon glade and wind slicks; the planar mirror pass.

### Rain and snow in the air, and clouds: how a toy adopts them

Both are new common versions, so a move changes that toy's look. Tom decides per toy.

- `ppRain()` and `ppSnow()` draw on the frame: no particles, no world light. Good for a new environment and for `window`, `trainride`, `rain`, `washline`.
  `viaduct` and `frietkot` light their rain in the world with particles; that stays.
- `skClouds()` is one flat, drifting deck with a lit side and a shaded side. `skyAt()` gives both colours for the hour.
  `window` (a cloud volume) and `walker` keep their own clouds. `fireworks`, `windfarm`, `washline` and `trainride` could take the deck.
- In a mirror (water), take the sky and the clouds once and only the lights per tap; the lab's scene pass shows how. Seven full taps doubled the frame time.

### Glow: how a toy adopts it

| Toy | Today | Replace with |
|---|---|---|
| `fireworks`, `viaduct`, `launch` | `makeOrbs`: a core and a skirt per light, then a roll-off | `gwOrb()` in the loop, `gwRoll()` after it: the same math |
| `lichtenberg`, `dijkstra` | Own 13-tap `DOWN_FS`, 9-tap `UP_FS`, and the loop that runs them | `bloomChain(gl)` and one `render()` call. Their caps differ (6 and 5): pass `cap`. `lichtenberg` also reads a wide level; it keeps its own chain unless that is exposed |
| `vortex`, `flametest`, `windmap`, `trails`, `glow` and other raw toys | Smaller chains (5-tap, or bright and blur) | `bloomChain(gl)` gives a rounder glow; that is a look change, so Tom decides |
| three.js toys | `UnrealBloomPass` | Stays |

`render()` changes GL state: its program, framebuffer, viewport, texture units 0 and 1, blending off, no vertex array. Set yours again after it.
Size every render target before the first pass of a frame. A resize binds the texture, and that broke one frame in the lab when it sat between two passes.

### Output: how a toy adopts it

For raw WebGL2 toys only. A three.js toy keeps the renderer's ACES and its `OutputPass`.

| Toy | Today | Replace with |
|---|---|---|
| `lava`, `pool`, `vortex`, `dijkstra`, `lichtenberg`, `chocolate`, `rubens`, `bismuth`, `flametest`, `beer` | Local `aces()` and `srgb()` | `ouAces()`, `ouSrgb()`: the same functions. Each toy keeps its own exposure number |
| `stone` (done 2026-11-15) | Local `aces()`, then `pow(c, 1/2.2)` | `ouAces()`. The 2.2 gamma stays: `ouSrgb` would change the picture |
| `rain`, `frost`, `chladni` | Local `knee()`, `srgb()` and a dither line | `ouDither(ouSrgb(ouKnee(col)), px)`; keep the toy's own offset in `px`. `eyes` has its own knee numbers and stays |
| About twenty more raw toys | `+ (hash(px) - 0.5) / 255.0` | `ouDither(c, px)`: the same hash |

A new raw toy ends its last pass with `ouFilm(col, exposure, gl_FragCoord.xy)`.
`ouFilmAces(col, exposure, px)` is the same with Stephen Hill's fitted ACES curve and its colour matrices. On the environment runner, `env.state.tone = 'aces'` picks it; the default `'film'` keeps `ouFilm`. Tornado alley is the one toy on it (2026-11-17).

### Detail: how a toy adopts it

About twenty toys carry the same slow-frame watch by hand (`rung`, `slowT`, `watchdog`): `bench`, `chocolate`, `fire`, `flametest`, `foil`, `glow`, `ice`, `ink`, `lichtenberg`, `oilslick`, `rubens`, `sequin`, `spark`, `stone`, `subway`, `sunbeam`, `trainride`, `vortex`, `windfarm`, `windmap`.

| Today | Replace with |
|---|---|
| `let rung`, `watchdog(dt)`, `pixelRatio(w, h, { low: rung > 0 })`, `onQuality(() => { rung = 0; ... })` | `const D = detail({ maxDpr, budget, onChange: resize })`, then `D.dpr(w, h)` and `D.frame(dt)` |

The numbers are Subway's: the first four seconds do not count, then two seconds under 38 fps step down once.
A toy with a different rule keeps its own watch.

### Sky and haze: how a toy adopts it

| Toy | Today | Replace with |
|---|---|---|
| `canal`, `launch`, `meteor`, `fireworks` | `k2stars` (`k2starsQ` in `fireworks`) | `skStars(dir)`: the same stars |
| `canal`, `launch`, `meteor`, `fireworks`, `viaduct` | `k2hazeAmount` | `skHaze(cameraPosition, P, uHaze, uHazeH)`. `canal` keeps its 0.86 cap. Each toy keeps its own haze colour |
| `meteor` | `duskGlow` and the `DUSK` palettes | `skDusk()`; `skyAt()` holds its three palettes as night, blue hour and last light |
| `fireworks`, `canal`, `launch` | Own sky gradients (night dome, canal glow, dawn) | These are each toy's look; they stay unless Tom wants the common sky |

A new environment calls `skyAt(hour)` in JS and `skSky()` in the shader, then `skHaze()` on far things.
`skStarField()` is the livelier star field from Buoy Business: tint and twinkle per star.
The day and dawn palettes in `skyAt()` are a first proposal; Tom sets the final ones.

### Grade: how a toy adopts it

| Toy | Copy today | Replace with |
|---|---|---|
| `fireworks`, `canal`, `bread`, `meteor` | `makeGrade` (integer hash) | `new ShaderPass(gradePass(POST))`. Pass `res` and `tint` as three.js vectors if the toy calls `.set` on them. `meteor` keeps its letterbox line, so it uses the parts |
| `viaduct` | `makeGrade` (sine hash) | `gradePass({ ..., noise: 'sin' })`; its hex tint step stays |
| `subway` | The grade `ShaderPass` (gradient noise) | `gradePass({ ..., noise: 'ign' })` |
| `trainride` | The grade `ShaderPass` with exposure, saturation, contrast | The parts: `gdVignette`, `gdGrain(gdIgn(vUv * uRes), ...)`; its own three steps stay |
| `launch` | `makeGrade` with fringe, split tone, seed, letterbox | The parts (lab: Ten seconds); grain weights `vec2(1.2, 0.6)` |
| `frietkot` | `makeGrade` with tape look, split tone, flicker | The parts (lab: Frietkot); `gdHashU` takes its frame offset |

A raw WebGL2 toy calls `gdGrade()` once at the end of its last pass.
Not shared, on purpose: split tone (two toys, two formulas), letterbox (two toys), exposure and contrast (one toy).

### Lens flare: how a toy adopts it

`shaderbench/` shows the exact B source for each copy; paste it from there.

| Toy | Copy today | Replace with |
|---|---|---|
| `walker` | `POST_FS`: veil, streak, ghosts, screen blend | The parts, with `uBand` and `uHard` (lab: Beach walker). Keep the depth cover, haze pass, vignette and grade |
| `window` | `flare()` in `window/src/shader.ts` | The parts in its ten-slot loop (lab: Window seat). `flareSlots(10)` can pack `uFlr` and `uFlrC` |
| `bread` | The flare `ShaderPass` | The parts with its own numbers (lab: Broodautomaat). Keep its blend |
| `fireworks`, `meteor` | `makeFlares` | `flWarm`, `flStreak`, `flGhosts` (lab: Fireworks). The local `warm()` goes |

New users (`launch`, `canal`, `viaduct`, `trainride`) call `flFlare()` and `flScreen()`: the Look rule's flare in one call.
`flareAt()` gives a raw WebGL2 toy the light's place on the frame.

#### The Buoy Business flare

Tom picked it on 2026-11-22 (bean `stimming-58zx`). `flBuoy()` draws Havoc's flare: one orb, a thin line in a soft sheath, warm ghosts.
It adds light in linear colour, before bloom and tone mapping. `FLARE_BUOY` holds the Buoy Business panel values; `FL_BB` holds its look.

Tom, 2026-11-22: "dont alter look of current adopters".

- `flFlare()` and its parts stay as they are. The toys on them keep their look.
- A toy with a hand copy moves onto the parts with its own numbers: the same frame, within 1 / 255.
- A new flare uses `flBuoy()`. A raw WebGL2 toy calls it in its shader; a three.js toy with many lights uses `new ShaderPass(flarePass({ slots: buoySlots(n) }))`.
- `flRingTap()` gives the nine depth taps round the light. The toy tests its own depth, because each toy stores depth its own way.
- `flareFade()` and `flareEdge()` fade a light with distance and at the frame edge, as Buoy Business does.
- fxlab: the Buoy Business copy and `spikes/flare-buoy.html` (Havoc, `flFlare()`, `flBuoy()` side by side).

Rules:

- One effect at a time. Tom picks.
- No toy moves onto a module here. This plan names the toys that can adopt it; each toy's own chat does the move.
- A module must draw the same picture as the copy it replaces, before any toy adopts it.

### Film: how a toy adopts it

`shared/film.ts` holds the maths (frame cap, frame blend, shutter); two files draw it. Status, 2026-12-13: no toy loads either.

| Host | Module | Call |
|---|---|---|
| Raw WebGL2 or three.js WebGL | `shared/film-gl.js` | `makeFilm(gl)`, then `render(now, motion)` after the toy's own draw |
| three.js WebGPU | `shared/film-tsl.js` | `makeFilm(TSL, GPU, renderer, { camera, depth })`, the frame into `frame()`, then `render(now)` |

- The toy holds the cap: while Film is on, it draws only when `filmDue(now, last, look.fps)`.
- The finish (split, halation, dirt, roll-off, grain) is on both: `makeFinish` on WebGPU, and the show pass of `film-gl` on WebGL2 (2026-12-13). A toy's preset is `makeFilm(gl, { finish: { grain, split, hal, dirt, roll } })`, each 1 at Star Chart's look; lens dirt needs `film.setLight()`.
- Planetarium, Deep field and Star Chart use shared Film; their own copies are gone (2026-12-13).

## Stock

Counts come from a search of every toy page on 2026-11-09, not from a full read of each.
Toys are named by folder. "K2" is the night-scene kit that Night viaduct built and later toys copied by hand.

| Effect | Where it lives now | Toys | Source to keep | Effort |
|---|---|---|---|---|
| Pane rain, pane fog | `shared/glassrain.js` | `trainride`, `window`; lab `glasslab/` | The shared module (Tom's base) | Done |
| Disc bokeh | `shared/bokeh.js`. By hand: `windfarm` `dofPass`, `motorway` `tilt0`, `bread` `tilt`, `frietkot` `tiltPass` | `trainride` shared; 4 by hand | The shared module. Havoc: `discBlur`, `tiltShift` in `src/engine/post.js` | Done. A tilt-shift band helper: S |
| Lens flare | `walker` `POST_FS`, `window/src/shader.ts` `flare()`, `bread` flare pass, `fireworks` `makeFlares`, `meteor` `makeFlares` | 5 by hand | `walker` `POST_FS` (the Look rule's reference). Slots from `window`. Warmth, length and thinness knobs from Havoc `src/view/lensflare.js`; orb from `orbNode` | Built: `shared/flare.js` |
| Grade: tint, vignette, grain | `makeGrade` (K2) in `viaduct`, `fireworks`, `launch`, `meteor`, `canal`, `bread`, `frietkot`. Variants in `subway`, `trainride`, `windfarm`, `motorway`, `beer`, `dandelion` | 7 near word for word; 6 variants | `launch` `makeGrade`: integer pixel hash, grain seed | Built: `shared/grade.js` |
| Output: ACES fit, sRGB, dither | Raw WebGL2 toys: `aces()` in 10, `srgb()` in 19, a dither line in 22. three.js toys use the renderer's ACES | 10 to 22 | `pool` `aces` and `srgb`; `walker` dither | Built: `shared/output.js` |
| Noise: hash, value noise, fbm | Every shader toy: value noise in about 50 files, fbm in 35, three hash families | 50+ | `grH`, `grN`, `grFbm` in `glassrain.js` (the same text as `K2_NOISE`) | S. For new toys only: a new hash changes each old pattern |
| Night sky: gradient, stars | `K2_SKY` in `viaduct` (port, pass), `fireworks`, `launch`, `meteor`, `canal`. Own sky in `window`, `flock`, `trails`, `nvg`, `trainride`, `walker`, `windfarm` | 5 on K2; 7 own | `meteor` `duskGlow` and `k2stars`. Havoc `starField` (`src/view/aqua/sea.js:138`): tint and twinkle per star | Built: `shared/sky.js` |
| Height haze | `K2_HAZE` in the same five. Own haze in `trainride`, `frietkot`, `motorway`, `bread` | 5 on K2; 4 own | `meteor` `k2hazeAmount`: the fog integral in closed form. Haze colour stays per toy | Built: `skHaze()` in `shared/sky.js` |
| Bloom | three.js: `UnrealBloomPass` in 18 toys (`makeBloom` wrapper in 7). Raw WebGL2: an own down and up chain in about 20 toys. `motorway` `SoftBloom` | 18 and 20 | three.js toys keep the addon. Raw: the `lichtenberg` chain (13-tap down, tent up) | Built: `bloomChain()` in `shared/glow.js` |
| Water surface | `trainride`, `fireworks`, `launch`, `canal`, `viaduct/src/port.ts`, `windfarm` `swell`, `walker` `SEA_FS`, `window` `seaField`, `meteor`, `nvg/harbour.js`, `dijkstra` | 11, all different | `windfarm` `swell` (each wave fades by pixel footprint). Havoc: `swell.js` and `swellmath.js` (wave sets, envelope, bent crests); `src/view/water.js:147` (two ripple layers, glint roll-off, backlit crests); `sea.js:585` rain rings; `sea.js:618` moon glade | First cut built: `shared/water.js` |
| Water mirror: the smeared reflection | `tMirror` in `canal`, `fireworks`, `launch`, `viaduct/src/port.ts` | 4 | `fireworks` | M. Part of water |
| Light orbs, point flares | K2 orbs in `viaduct`, `fireworks`, `launch`; point flares in `viaduct/src/port.ts`, `pass.js`; `windfarm` lights | 4 | `fireworks` orbs | Built: `gwOrb()` in `shared/glow.js` |
| Rain and snow in the air | `viaduct` (K2 precipitation), `canal`, `trainride`, `window`, `rain`, `frietkot`, `washline` | 7, all different | `viaduct/src/port.ts`. Havoc `src/view/aqua/weatherfx.js`: each drop's place is a function of seed and time | A screen version is built: `shared/precip.js`. World particles lit by lamps: `shared/precipfield.js` (Whiteout; Frietkot next). Other toys keep their own unless Tom moves them |
| Clouds | `window` (`shared/cloudnoise.js`, a volume), `fireworks`, `flock`, `trainride`, `washline`, `windfarm`, `walker`; volumes in `railgun`, `tornado`, `wires` | 7, all different; the two-lobe phase in 4 | None. Each toy's clouds are its own look | A common deck is built: `skClouds()` in `shared/sky.js`. The two-lobe phase is built: `clPhase()` in `shared/clouds.js` (`railgun` uses it; `window` and `tornado` adopt later). Toys keep their own clouds unless Tom moves them |
| Light shafts | `walker` `HAZE_FS`, `frietkot`, `sunbeam`, `pins`; under clouds: `railgun`, `wires` | 4 own, 2 shared | `railgun` `shaftSky` (Tom, 2026-11-22: the look for East Van Alley) | Built for cloud shadows: `shared/clouds.js` (`clShaftLook`, `clShaftsField`, `clShaftGate`). The look is common; each toy gives its own occlusion source. The four own shafts stay |
| Caustics | `pool`, `beer`, `snow` | 3 | `pool`. Havoc `causticWeb` (`sea.js:186`) | Built for raw WebGL2: `shared/caustics.ts`. `pool` uses it |
| Box fog | Havoc only: `src/view/aqua/boxfog.js` | 0. It could suit `sunbeam`, `windfarm` | Havoc | S. Low demand |

In three or more toys today: lens flare, grade, output, noise, night sky, height haze, bloom, water, water mirror, orbs, rain and snow, clouds, light shafts, caustics, and the tilt-shift blur.

## Havoc

Havoc's shader library (`src/engine/tsl`, bean `hvc-01d1`) is still a plan. The code sits in `src/view` and `src/engine/post.js`, as three.js TSL.
A port reads the TSL and writes the same math in GLSL. Havoc stays read-only.

| Havoc effect | File | Port to GLSL? |
|---|---|---|
| Lens flare: streak, ghosts, warmth | `src/view/lensflare.js`, `orbNode` in `src/engine/post.js` | Yes. Stimming already holds two hand ports |
| Disc bokeh, tilt-shift | `src/engine/post.js` | Done: `shared/bokeh.js` |
| Star field | `src/view/aqua/sea.js:138` | Yes, with the sky module |
| Swell: sets, envelope, bent and short crests | `src/view/swell.js`, `swellmath.js` | Yes, with the water module |
| Classic water (Glass) | `src/view/water.js:147` | Parts only: ripple layers, glint roll-off, backlit crests. The rest needs Havoc's solver texture |
| Sea extras: rain rings, moon glade, wind slicks, lamp glints | `src/view/aqua/sea.js:567` to `716` | Later, as water options |
| Searchlight on water | `hvc-xtcm` | Wait: Havoc has not built it |
| Weather: analytic rain and snow | `src/view/aqua/weatherfx.js` | Yes, with rain and snow |
| Caustic web | `src/view/aqua/sea.js:186` | No: `shared/caustics.ts` traces the light through the water |
| Box fog | `src/view/aqua/boxfog.js` | Later; no toy needs it today |

## Share first

1. **Lens flare** (`shared/flare.js`). Five hand copies, one Look rule, one Havoc source. Small, and the A/B is easy to judge.
   Could adopt: `walker`, `window`, `bread`, `fireworks`, `meteor`. New users: `launch`, `canal`, `viaduct`, `trainride`.
2. **Grade** (`shared/grade.js`): tint, vignette and grain. Seven copies are near word for word, so the risk is the lowest.
   Could adopt: `viaduct`, `fireworks`, `launch`, `meteor`, `canal`, `bread`, `frietkot`, then `subway`, `trainride`.
3. **Water surface** (`shared/water.js`): wave slopes that never alias, Fresnel, glitter; Havoc's swell sets. Eleven toys, eleven waters. The largest gain and the largest job.
   Could adopt: `trainride`, `fireworks`, `launch`, `canal`, `viaduct`, `windfarm`, `meteor`.
4. **Night sky and haze** (`shared/sky.js`): the K2 gradient, Havoc's stars, the height-haze integral.
   Could adopt: `viaduct`, `fireworks`, `launch`, `meteor`, `canal`.
5. **Output** (`shared/output.js`): ACES fit, sRGB and dither for raw WebGL2 toys. Dull, but in the most pages.
   Could adopt: `pool`, `lava`, `vortex`, `dijkstra`, `lichtenberg`, `chocolate`, `rubens`, `bismuth`, `flametest`, `beer`.

Recommended first: lens flare.
