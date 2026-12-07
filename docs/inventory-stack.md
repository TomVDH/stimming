# Inventory: size, libraries, extensions, shared modules

Audit for Stimming 1.2, 2026-12-07. Bean `stimming-url8`.
`node tools/stackaudit.mjs --write` writes the data to `docs/inventory-stack.json`. `--table` prints every toy by size.
The counts below are from this date. `toys.json` stays the one list of toys; the JSON holds the per-toy rows.

## How it counts

| Part | Rule |
|---|---|
| Own size | Tracked files in the toy's folder, plus its built `dist/`. Raw bytes on disk. |
| Left out | `.md`, `src/`, `tsconfig.json` (Pages skips them). Dev files: `qa/`, `dev/`, `archive/`, `protos/`, `bake/`, `tests/`, `tools/`, `spike-*`, `probe-*`, `qa*`, `*.py`, every `.html` except `index.html`, and a subfolder with its own `index.html`. |
| `legacy.html` | Its own column. Only the Classic link opens it. |
| `dist/` | Counted without the inline source map of the dev build. Pages builds with no map. |
| Shell | `stim.js`, `intro.js`, `signal.js` and their graph, `stim.css`, `intro.css`, `signal.css`, the fonts, `toys.json`. The audit counts this graph for every toy. It sits outside the toy budget. |
| Shared extra | The `shared/` modules a toy loads beyond the shell, with their imports. |
| Libraries | Real imports (`from 'three'`, `kit.tone()`), not the importmap. The importmap costs nothing until a module imports. |
| Hand-rolled, gaps | Text patterns. They point at a place to look; confirm in the toy before a port. |

## 1. Size

### Bands (Tom, 2026-11-27)

| Band | Own size | Toys |
|---|---|---|
| Recommended | up to 2.5 MB | 168 |
| Comfortable | 2.5 to 5 MB | 5 |
| S-tier | 5 to 10 MB | 3 |
| Over every band | over 10 MB | 2 |

The median toy is 64 KB. The shell is 817 KB raw, 360 KB gzipped; the fonts and `fonts.css` are 199 KB of it. The largest shared extra is 412 KB (Tarp wrap).

### Toys over 1 MB

| Toy | Shelf | Own | Band | First open | Note |
|---|---|---|---|---|---|
| Dijkstra | main | 66.8 MB | over | about 0.5 MB | 184 map grabs in `maps/`. It fetches one grab when you pick it. |
| Scope | main | 31.4 MB | over | about 1.5 to 4 MB | 22 songs, each a sample kit and a MIDI file. It fetches one song when you pick it. Kits run to 4 MB. |
| Border Run | main | 8.8 MB | S-tier | not measured | Terrain maps and satellite tiles. |
| Train ride | main | 7.3 MB | S-tier | 7.3 MB | All terrain maps, satellite tiles and sounds load at start. `dev/` (2.8 MB) ships too. |
| Fake cash | main | 7.1 MB | S-tier | 7.1 MB | Every bill's four textures load at start (`Promise.all`). |
| Tornado | main | 4.4 MB | comfortable | about 0.5 MB | `flip/` (4.0 MB of video) is used only by `spike-flipbook.html`. Dead weight. |
| Beer pour | main | 3.5 MB | comfortable | not measured | `tex/studio_small_09_1k.hdr` is 1.5 MB. |
| Soup cauldron | main | 3.3 MB | comfortable | not measured | `dist/main.js` is 0.6 MB. |
| Window seat | main | 2.7 MB | comfortable | 2.7 MB | `cabin.mp3` is 1.8 MB. |
| Star chart | main | 1.9 MB | recommended | 1.9 MB | Code and articles. |
| Railgun | main | 1.9 MB | recommended | 1.9 MB | `dist/main.js` is 0.6 MB; sounds 1.2 MB. |
| Fruit | main | 1.2 MB | recommended | 1.2 MB | Preview stills. |
| Observatory | main | 1.0 MB | recommended | 1.0 MB | Three `dist/` bundles. |

Lab and Archive toys over 1 MB: 1.

### Dev files that ship

The Pages workflow copies every file in a toy folder except `.md`, `src/` and `tsconfig.json`. Dev files ship with the site: 17.4 MB over all toys.
Train ride carries 2.8 MB (`dev/`), Wafer and Viaduct 1.4 MB each. Tornado's `flip/` adds 4.0 MB. Bean `stimming-z9je` holds the fix.
The list omits 6 Lab and Archive toys with dev files.

### Proposed changes to the limits

The standard changes only from Tom's words. These are proposals.

1. **Measure the first open, not the folder.** A visit pays for what loads before the first frame. Dijkstra and Scope fetch one item on a pick; their folders are catalogues. Budget the first open against the bands, and give each lazily fetched item its own cap (proposal: 2.5 MB per item). Scope's kits (up to 4 MB) then need a look.
2. **Name the S-tier toys.** Nothing marks a toy as S-tier today. Proposal: Tom names them, and the toy's doc says so on one line. Border Run, Train ride and Fake cash are the only toys in the band now. Fake cash could load each bill on demand and fall to about 2 MB.
3. **Give the shell its own budget.** The shell loads on every toy and grows with each bar feature. Proposal: 700 KB raw, measured by this script. The fonts are 24 percent of it.
4. **Dev files leave the site.** They count against no budget, but they ship. Pages skips `dev/`, `archive/`, `protos/`, `bake/`, `qa/`, spike and probe pages (bean `stimming-z9je`).
5. **Count raw bytes, built.** Raw bytes on disk, `dist/` without a source map. Gzip helps text only; images, sound and video dominate the large toys.

## 2. Libraries, extensions, shared modules

### Libraries in use

| Library | Pin | Toys | Main | Lab | Note |
|---|---|---|---|---|---|
| culori | 4.0.1 | 158 | 80 | 78 | Direct import. The shell loads it for every toy anyway. |
| three | 0.170.0 | 76 | 35 | 41 | Imports of `three` or `three/addons`. |
| three/webgpu, three/tsl | 0.186.1 | 8 | 6 | 2 | Galaxy, Fire, Ink, Spark wheel, Cauldron, Jet hover, Beer pour. |
| Tone.js | 15.0.4 | 16 | 11 | 5 | Through `audioKit()`. |
| simplex-noise | 4.0.3 | 11 | 7 | 4 | |
| GSAP | 3.13.0 | 5 | 2 | 3 | |
| js-yaml | 4.1.0 | 1 | 1 | 0 | ShadyOS |
| ZzFX | 1.3.2 | 1 | 1 | 0 | Fireworks |

No toy pins a version off the set. No toy loads a CDN library outside the set. Every toy loads the shell.
The WebGPU list names main shelf and Slate toys only. Lab and Archive toys outside that list: 1.

### three.js addons

| Addon | Toys |
|---|---|
| `postprocessing/EffectComposer`, `UnrealBloomPass` | 43 each |
| `postprocessing/RenderPass`, `ShaderPass`, `OutputPass` | 40, 41, 39 |
| `utils/BufferGeometryUtils` | 23 |
| `geometries/RoundedBoxGeometry` | 18 |
| `environments/RoomEnvironment` | 17 |
| `tsl/math/curlNoise`, `tsl/display/BloomNode` | 5, 5 |
| Others (Reflector, GTAOPass, GLTFLoader, Line2, OrbitControls and more) | 1 to 12 each |

### WebGL extensions

| Extension | Toys | Note |
|---|---|---|
| `EXT_color_buffer_float` | 79 | Float render targets. `environment.js` and `glow.js` also ask. |
| `EXT_color_buffer_half_float` | 27 | |
| `KHR_parallel_shader_compile` | 22 | `gl.js` asks for it; these 22 toys also ask on their own. |
| `OES_texture_float_linear` | 13 | |
| `WEBGL_lose_context` | 9 | Releases the context on leave. |
| `EXT_disjoint_timer_query_webgl2` | 2 | Railgun, Tornado: GPU timing. |
| `EXT_texture_compression_rgtc` | 1 | Gas giant |
| `WEBGL_debug_renderer_info` | 3 | Pool, Tornado and Gas giant read the GPU name; check the use against the privacy rule. |

### Shared modules beyond the shell

| Module | Toys | Main shelf and Slate users |
|---|---|---|
| `detail.js` | 71 | cauldron, meshball, washer, windtunnel, schlieren, steelwool, kintsugi, rupert, bowl, tornado, subway, carwash, wires, contour, sorting, starchart, dichroic, fruit, opal, aquarium, doubleslit, epicycles, foghorn, tide, glowworm, greenwave, hurricane, icebreach, interchange, jethover, lavacoast, leafshadows, milkcrown, purr, stirbar, gasgiant, terrarium, traffic, turing, waterwheel, rosewindow, whiteout, boomerang |
| `glow.js` | 45 | meshball, washer, steelwool, rupert, bowl, tornado, carwash, wires, sorting, starchart, dichroic, opal, doubleslit, epicycles, foghorn, tide, glowworm, hurricane, interchange, lavacoast, leafshadows, milkcrown, purr, stirbar, moire, gasgiant, terrarium, traffic, waterwheel, rosewindow, whiteout |
| `gl.js` | 178 | all 119 main shelf and Slate toys |
| `grade.js` | 32 | meshball, washer, steelwool, rupert, bowl, tornado, carwash, wires, foghorn, hurricane, milkcrown, purr, stirbar, moire, gasgiant, terrarium, beer, flarestack, whiteout |
| `output.js` | 29 | dijkstra, meshball, washer, windtunnel, schlieren, steelwool, kintsugi, rupert, bowl, tornado, carwash, wires, foghorn, glowworm, hurricane, lavacoast, purr, gasgiant, terrarium, beer |
| `flare.js` | 13 | railgun, tornado, starchart, foghorn, launch, terrarium, beer, flarestack, whiteout |
| `sky.js` | 15 | tornado, carwash, wires, foghorn, jethover, terrarium, rosewindow, flarestack, scramble |
| `glassrain.js` | 11 | window, trainride, tornado, carwash, foghorn, hurricane, gasgiant, terrarium, beer, benelux |
| `smoke.js` | 10 | wires, hurricane, lavacoast, pickle, tarpwrap, whiteout |
| `bokeh.js`, `water.js`, `wetglass.js` | 8, 9, 7 respectively | trainride, tornado, carwash, foghorn, gasgiant, terrarium, beer, benelux, flarestack |
| `precip.js`, `glsl-prune.js` | 5, 7 respectively | tornado, carwash, foghorn, gasgiant, terrarium, tarpwrap |
| `environment.js`, `weather.js` | 4, 5 respectively | tornado, foghorn, terrarium |
| `clouds.js` | 5 | railgun, wires, hurricane, gasgiant, tarpwrap |
| `daytime.js` | 7 | wires, foghorn, jethover, rosewindow, flarestack, scramble |
| `loadwatch.js`, `rocket.js` | 3, 2 respectively | tornado, gasgiant, tarpwrap, launch |
| `fire.js`, `air.js`, `precipfield.js` | 1, 4, 4 respectively | fire, tarpwrap, flarestack, wires, whiteout |

`gl.js` reaches every toy because `annex.js` imports it when the Annex opens.
The lists omit 59 Lab and Archive toys.

### Hand-rolled: adopt the module

A toy matches the pattern and does not load the module. Confirm each in the toy before the port. Main shelf toys first.

| Module | Toys | Main shelf and Slate | What the toy does |
|---|---|---|---|
| `gl.js` | 42 | kaleido, neon, chladni, pool, putty, scope, rain, lava, eyes, sonar, trails, chamber, windmap, vortex, meshball, washer, oilslick, windtunnel, schlieren, lichtenberg, steelwool, foil, marble, rupert, observatory, plasma, carwash, glow, purr, turing | Compiles its own shaders |
| `oklchLinear()` | 36 | fidget, domino, kaleido, soap, glass, chladni, pendulum, tvtree, balloons, eyes, dijkstra, steelwool, kintsugi, marble, plasma, snow, harmono, opal, dandelion, musicbox, tesseract, wafer | Copies the sRGB to linear `lin()` |
| `whenVisible()` | 33 | fidget, pins, galaxy, prism, kaleido, ferro, neon, magnet, soap, glass, chladni, pool, rain, tvtree, balloons, bubbles, lava, eyes, marble, plasma, snow, harmono, dandelion, musicbox, tesseract | Watches `visibilitychange` itself |
| `output.js` | 16 | pool, lava, vortex, lichtenberg, dichroic, opal, leafshadows, turing, rosewindow | Defines its own ACES curve in GLSL; 15 are the same maths as `ouAces()` |
| `fitCanvas()` / `pixelRatio()` | 15 | cauldron, washer, marble, plasma, tornado, harmono, jethover, musicbox, gasgiant | Reads `devicePixelRatio` itself |
| `glow.js` `bloomChain` | 4 | trails, windmap, dijkstra, lichtenberg | Defines its own bloom function |
| `smoke.js` / `fire.js` | 8 | ink, window, vortex, observatory, tornado | Copies a phase or powder term |
| `grade.js` | 2 | windtunnel, starchart | Defines its own grain or grade function in GLSL |
| `sky.js` | 4 | walker, window, railgun | Rayleigh or Mie maths |
| `precip.js` / `precipfield.js` | 4 | pop, window, fireworks, viaduct | Own rain or snow |
| `water.js` | 4 | pool, windfarm | Gerstner or swell waves |
| `flare.js` | 1 | window | Defines its own lens flare function in GLSL |
| `output.js` (film, sRGB, knee) | 34 | kaleido, neon, chladni, pool, rain, lava, eyes, lichtenberg, marble, plasma, sorting, fakecash, doubleslit, epicycles, tide, interchange, milkcrown, stirbar, traffic, waterwheel, whiteout, wafer | Defines its own `film`, `srgb` or `knee` function; name match, confirm the maths |
| `sky.js` (own sky) | 22 | pool, walker, window, fireworks, trainride, washer, oilslick, rupert, observatory, tide, hurricane, icebreach, viaduct, gasgiant, launch, windfarm, stones | Defines its own `sky`, `skyCol`, `stars` or the old K2 `k2sky` and `k2haze` |
| `smoke.js` (`hg()`) | 8 | window, vortex, observatory, tornado, launch, rosewindow | Defines its own `hg()` phase function |
| `bokeh.js` | 4 | nvg, fruit, windfarm | Defines its own `coc()` depth-of-field blur |
| `daytime.js` | 9 | walker, railgun, observatory, tornado, carwash, gasgiant | Own sun and time of day, or `skyAt()` with no `daytime.js` |

The lists omit 59 Lab and Archive toys.

### Gaps: a new shared module would serve several toys

| Candidate | Toys | Status | What repeats |
|---|---|---|---|
| `voices.js` (synth voices) | 117 | Built in `shared/` (adopt per toy) | `createOscillator` voices, envelopes and gain chains |
| `pointer.js` (tap, drag, hold) | 106 | Built in `shared/` (adopt per toy) | Pointer capture with the 8 px and 260 ms rule |
| `noise.js` (GLSL noise) | 90 | Built in `shared/` (adopt per toy) | `hash`, value noise, `snoise`, `fbm` copies |
| Dispose kit (three.js leave) | 72 | New | Geometry, material, target and renderer teardown |
| `bloomPass` (three.js post chain) | 49 | Waits for Tom (decision 6) | `EffectComposer` plus `RenderPass`, `UnrealBloomPass`, `OutputPass`, in 44 toys |
| `envmap` (three.js room light) | 34 | New | `RoomEnvironment` and `PMREMGenerator` |
| `fluid.js` (grid fluid) | 31 | New; `cloudbottle/fluid.js` is a seed | Advect, divergence, Jacobi pressure on ping-pong targets |
| Sample loader | 7 | New | `decodeAudioData` with a cancel on hide |
| Volume kit (3D grid fluid) | 16 | New | `tuv`, `S`, `Pr`, `lightT`: a 3D grid fluid on a texture atlas (trilinear taps, pressure, light march) in Star Chart, Ice breach, Lava coast, Pickle, Tablecloth, Beer pour, Flare stack, Whiteout and Wrecking ball |
| Bicubic bloom | 5 | New | `bsw`, `bic`: a B-spline bicubic upsample patched into the bloom in Fireworks, Launch, Railgun and Ice |
| `sdf.js` (shape helpers) | 31 | New | `sdBox`, `smin`, `sdSeg`, `sdRBox` |
| PBR helpers | 16 | New | `fres`, `ggx`: Fresnel and GGX highlights |

The lists omit 59 Lab and Archive toys. Volume kit has 7 more matches outside the scope; Bicubic bloom has 1.

## 3. Next

- Built in part on 2026-12-06: `three-post.ts` (bloom, lens dirt, grade, depth of field) and `volnoise.ts` (the volume noise bake). The rest (`three-kit.js`, `createComposer` and `calmCap`, `sdf.js` + `pbr.js`, `fluid.js` + `volume.js`, `samples.js`) is planned in [shared-modules.md](plans/shared-modules.md).
- The module bench: `fxlab/` (Toys folds, ticks, One module, Plain). Its plan: `docs/plans/modulelab.md`.
- The desk's Feedback overview can read `docs/inventory-stack.json` (inventorylab is retired).
- Each adoption runs in that toy's own chat, one module at a time (`docs/code-health.md`).
