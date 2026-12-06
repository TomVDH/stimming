# Inventory: size, libraries, extensions, shared modules

Audit for Stimming 1.2, 2026-11-28. Bean `stimming-eard`.
`node tools/stackaudit.mjs --write` writes the data to `docs/inventory-stack.json`. `--table` prints every toy by size.
The counts below are from this date. `toys.json` stays the one list of toys; the JSON holds the per-toy rows.

## How it counts

| Part | Rule |
|---|---|
| Own size | Tracked files in the toy's folder, plus its built `dist/`. Raw bytes on disk. |
| Left out | `.md`, `src/`, `tsconfig.json` (Pages skips them). Dev files: `qa/`, `dev/`, `archive/`, `protos/`, `bake/`, `tests/`, `tools/`, `spike-*`, `probe-*`, `qa*`, `*.py`, every `.html` except `index.html`, and a subfolder with its own `index.html`. |
| `legacy.html` | Its own column. Only the Classic link opens it. |
| `dist/` | Counted without the inline source map of the dev build. Pages builds with no map. |
| Shell | `stim.js`, `intro.js`, `signal.js` and their graph, `stim.css`, `intro.css`, `signal.css`, the fonts, `toys.json`. Every toy loads it. It sits outside the toy budget. |
| Shared extra | The `shared/` modules a toy loads beyond the shell, with their imports. |
| Libraries | Real imports (`from 'three'`, `kit.tone()`), not the importmap. The importmap costs nothing until a module imports. |
| Hand-rolled, gaps | Text patterns. They point at a place to look; confirm in the toy before a port. |

## 1. Size

### Bands (Tom, 2026-11-27)

| Band | Own size | Toys |
|---|---|---|
| Recommended | up to 2.5 MB | 167 |
| Comfortable | 2.5 to 5 MB | 5 |
| S-tier | 5 to 10 MB | 2 |
| Over every band | over 10 MB | 2 |

The median toy is 60 KB. The shell is 612 KB raw, 334 KB gzipped; the fonts are 243 KB of it. The largest shared extra is 109 KB (Tornado).

### Toys over 1 MB

| Toy | Shelf | Own | Band | First open | Note |
|---|---|---|---|---|---|
| Dijkstra | main | 66.8 MB | over | about 0.5 MB | 184 map grabs in `maps/`. It fetches one grab when you pick it. |
| Scope | main | 31.4 MB | over | about 1.5 to 4 MB | 22 songs, each a sample kit and a MIDI file. It fetches one song when you pick it. Kits run to 4 MB. |
| Train ride | main | 7.2 MB | S-tier | 7.2 MB | All terrain maps, satellite tiles and sounds load at start. `dev/` (2.7 MB) ships too. |
| Fake cash | main | 7.1 MB | S-tier | 7.1 MB | Every bill's four textures load at start (`Promise.all`). |
| Tornado | lab | 4.4 MB | comfortable | about 0.5 MB | `flip/` (4.0 MB of video) is used only by `spike-flipbook.html`. Dead weight. |
| Washing line | lab | 3.9 MB | comfortable | 3.9 MB | PBR textures in `tex/`. |
| Window seat | main | 2.7 MB | comfortable | 2.7 MB | `cabin.mp3` is 1.8 MB. |
| Railgun | main | 1.9 MB | recommended | 1.9 MB | `dist/main.js` is 0.6 MB; sounds 1.2 MB. |
| Star chart | main | 1.9 MB | recommended | 1.9 MB | Code and articles. |
| Fruit | main | 1.2 MB | recommended | 1.2 MB | Preview stills. |
| Observatory | main | 1.0 MB | recommended | 1.0 MB | Three `dist/` bundles. |

### Dev files that ship

The Pages workflow copies every file in a toy folder except `.md`, `src/` and `tsconfig.json`. Dev files ship with the site: 18.2 MB over all toys.
East Van carries 11.3 MB (`postcard/`, `bake/`), Train ride 2.7 MB (`dev/`), Wafer and Viaduct 1.4 MB each. Tornado's `flip/` adds 4.0 MB. Bean `stimming-z9je` holds the fix.

### Proposed changes to the limits

The standard changes only from Tom's words. These are proposals.

1. **Measure the first open, not the folder.** A visit pays for what loads before the first frame. Dijkstra and Scope fetch one item on a pick; their folders are catalogues. Budget the first open against the bands, and give each lazily fetched item its own cap (proposal: 2.5 MB per item). Scope's kits (up to 4 MB) then need a look.
2. **Name the S-tier toys.** Nothing marks a toy as S-tier today. Proposal: Tom names them, and the toy's doc says so on one line. Train ride and Fake cash are the only toys in the band now. Fake cash could load each bill on demand and fall to about 2 MB.
3. **Give the shell its own budget.** The shell loads on every toy and grows with each bar feature. Proposal: 700 KB raw, measured by this script. The fonts are 40 percent of it.
4. **Dev files leave the site.** They count against no budget, but they ship. Pages skips `dev/`, `archive/`, `protos/`, `bake/`, `qa/`, spike and probe pages (bean `stimming-z9je`).
5. **Count raw bytes, built.** Raw bytes on disk, `dist/` without a source map. Gzip helps text only; images, sound and video dominate the large toys.

## 2. Libraries, extensions, shared modules

### Libraries in use

| Library | Pin | Toys | Main | Lab | Note |
|---|---|---|---|---|---|
| culori | 4.0.1 | 154 | 64 | 90 | Direct import. The shell loads it for every toy anyway. |
| three | 0.170.0 | 67 | 26 | 41 | Imports of `three` or `three/addons`. |
| three/webgpu, three/tsl | 0.186.1 | 6 | 5 | 1 | Galaxy, Fire, Ink, Spark wheel, Cauldron, Jet hover. |
| Tone.js | 15.0.4 | 17 | 11 | 6 | Through `audioKit()`. |
| simplex-noise | 4.0.3 | 11 | 6 | 4 | |
| GSAP | 3.13.0 | 6 | 2 | 4 | |
| js-yaml | 4.1.0 | 1 | 1 | 0 | ShadyOS |
| ZzFX | 1.3.2 | 1 | 1 | 0 | Fireworks |

No toy pins a version off the set. No toy loads a CDN library outside the set. Every toy loads the shell.

### three.js addons

| Addon | Toys |
|---|---|
| `postprocessing/EffectComposer`, `UnrealBloomPass` | 45 each |
| `postprocessing/RenderPass`, `ShaderPass`, `OutputPass` | 43, 42, 40 |
| `utils/BufferGeometryUtils` | 22 |
| `geometries/RoundedBoxGeometry` | 17 |
| `environments/RoomEnvironment` | 16 |
| `tsl/math/curlNoise`, `tsl/display/BloomNode` | 6, 5 |
| Others (Reflector, GTAOPass, GLTFLoader, Line2, OrbitControls and more) | 1 to 4 each |

### WebGL extensions

| Extension | Toys | Note |
|---|---|---|
| `EXT_color_buffer_float` | 87 | Float render targets. `environment.js` and `glow.js` also ask. |
| `EXT_color_buffer_half_float` | 30 | |
| `KHR_parallel_shader_compile` | 27 | `gl.js` asks for it; 26 of these toys ask on their own. |
| `OES_texture_float_linear` | 14 | |
| `WEBGL_lose_context` | 9 | Releases the context on leave. |
| `EXT_disjoint_timer_query_webgl2` | 2 | Railgun, Tornado: GPU timing. |
| `EXT_texture_compression_rgtc` | 1 | Gas giant |
| `WEBGL_debug_renderer_info` | 1 | Pool. It reads the GPU name; check the use against the privacy rule. |

### Shared modules beyond the shell

| Module | Toys | Main shelf users |
|---|---|---|
| `detail.js` | 71 | cauldron, meshball, washer, ladder, windtunnel, schlieren, steelwool, kintsugi, rupert, bowl, subway, carwash, wires, contour, sorting, starchart, dichroic, fruit, opal |
| `glow.js` | 50 | cauldron, meshball, washer, ladder, steelwool, rupert, bowl, carwash, wires, sorting, starchart, dichroic, opal |
| `gl.js` | 49 | shadyos, dijkstra, kintsugi, bowl, wires, contour, sorting, starchart, dichroic, opal |
| `grade.js` | 35 | cauldron, meshball, washer, ladder, steelwool, rupert, bowl, carwash, wires |
| `output.js` | 33 | dijkstra, cauldron, meshball, washer, ladder, windtunnel, schlieren, steelwool, kintsugi, rupert, bowl, carwash, wires |
| `flare.js` | 12 | railgun, starchart |
| `sky.js` | 12 | carwash, wires |
| `glassrain.js` | 10 | window, trainride, carwash |
| `smoke.js` | 8 | none |
| `bokeh.js`, `water.js`, `wetglass.js` | 7 each | trainride, carwash |
| `precip.js`, `glsl-prune.js` | 5 each | carwash |
| `environment.js`, `weather.js` | 4 each | none (foghorn, lanterns, terrarium, tornado) |
| `clouds.js` | 4 | railgun, wires |
| `daytime.js` | 4 | wires |
| `loadwatch.js`, `rocket.js` | 2 each | none |
| `fire.js`, `air.js`, `precipfield.js` | 1 each | fire |

### Hand-rolled: adopt the module

A toy matches the pattern and does not load the module. Confirm each in the toy before the port. Main shelf toys first.

| Module | Toys | Main shelf | What the toy does |
|---|---|---|---|
| `gl.js` | 47 | kaleido, neon, chladni, pool, putty, scope, rain, lava, eyes, sonar, trails, chamber, windmap, vortex, cauldron, meshball, washer, oilslick, ladder, windtunnel, schlieren, lichtenberg, steelwool, foil, marble, rupert, observatory, plasma, carwash | Compiles its own shaders |
| `oklchLinear()` | 39 | fidget, domino, kaleido, soap, glass, chladni, pendulum, tvtree, balloons, eyes, dijkstra, ladder, steelwool, kintsugi, marble, plasma, snow, harmono, opal | Copies the sRGB to linear `lin()` |
| `whenVisible()` | 35 | fidget, pins, galaxy, prism, kaleido, ferro, neon, magnet, soap, glass, chladni, pool, rain, tvtree, balloons, bubbles, lava, eyes, marble, plasma, snow, harmono | Watches `visibilitychange` itself |
| `output.js` | 17 | pool, lava, vortex, lichtenberg, dichroic, opal | Defines its own ACES curve in GLSL; 16 are the same maths as `ouAces()` |
| `fitCanvas()` / `pixelRatio()` | 14 | washer, marble, plasma, harmono | Reads `devicePixelRatio` itself |
| `glow.js` `bloomChain` | 5 | trails, windmap, dijkstra, lichtenberg, observatory | Defines its own bloom function |
| `smoke.js` / `fire.js` | 9 | ink, window, vortex, cauldron, observatory | Copies a phase or powder term |
| `grade.js` | 2 | windtunnel, starchart | Defines its own grain or grade function in GLSL |
| `sky.js` | 4 | walker, window, railgun | Rayleigh or Mie maths |
| `precip.js` / `precipfield.js` | 4 | pop, window, fireworks | Own rain or snow |
| `water.js` | 2 | none (bismuth, meteor) | Gerstner or swell waves |
| `flare.js` | 1 | window | Defines its own lens flare function in GLSL |
| `output.js` (film, sRGB, knee) | 35 | kaleido, neon, chladni, pool, rain, lava, eyes, lichtenberg, marble, plasma, sorting, fakecash | Defines its own `film`, `srgb` or `knee` function; name match, confirm the maths |
| `sky.js` (own sky) | 23 | pool, walker, window, fireworks, trainride, washer, oilslick, rupert, observatory | Defines its own `sky`, `skyCol`, `stars` or the old K2 `k2sky` and `k2haze` |
| `smoke.js` (`hg()`) | 8 | window, vortex, observatory | Defines its own `hg()` phase function |
| `bokeh.js` | 5 | observatory, nvg, fruit | Defines its own `coc()` depth-of-field blur |
| `daytime.js` | 10 | walker, carwash, observatory, railgun | Own sun and time of day, or `skyAt()` with no `daytime.js` |

### Gaps: a new shared module would serve several toys

| Candidate | Toys | Status | What repeats |
|---|---|---|---|
| `voices.js` (synth voices) | 125 | Built in `shared/` (adopt per toy) | `createOscillator` voices, envelopes and gain chains |
| `pointer.js` (tap, drag, hold) | 109 | Built in `shared/` (adopt per toy) | Pointer capture with the 8 px and 260 ms rule |
| `noise.js` (GLSL noise) | 91 | Built in `shared/` (adopt per toy) | `hash`, value noise, `snoise`, `fbm` copies |
| Dispose kit (three.js leave) | 62 | New | Geometry, material, target and renderer teardown |
| `bloomPass` (three.js post chain) | 50 | Waits for Tom (decision 6) | `EffectComposer` plus `RenderPass`, `UnrealBloomPass`, `OutputPass`, in 44 toys |
| `envmap` (three.js room light) | 31 | New | `RoomEnvironment` and `PMREMGenerator` |
| `fluid.js` (grid fluid) | 31 | New; `cloudbottle/fluid.js` is a seed | Advect, divergence, Jacobi pressure on ping-pong targets |
| Sample loader | 7 | New | `decodeAudioData` with a cancel on hide |
| Volume kit (3D grid fluid) | 15 | New | `tuv`, `S`, `Pr`, `lightT`: a 3D grid fluid on a texture atlas (trilinear taps, pressure, light march) in Forge, Volcano, Steelworks, Ship launch, Star Chart and ten more |
| Bicubic bloom | 6 | New | `bsw`, `bic`: a B-spline bicubic upsample patched into the bloom in Fireworks, Launch, Meteor, Railgun, Ice, Observatory |
| `sdf.js` (shape helpers) | 34 | New | `sdBox`, `smin`, `sdSeg`, `sdRBox` |
| PBR helpers | 18 | New | `fres`, `ggx`: Fresnel and GGX highlights |

## 3. Next

- Built in part on 2026-12-06: `three-post.ts` (bloom, lens dirt, grade, depth of field) and `volnoise.ts` (the volume noise bake). The rest (`three-kit.js`, `createComposer` and `calmCap`, `sdf.js` + `pbr.js`, `fluid.js` + `volume.js`, `samples.js`) is planned in [shared-modules.md](plans/shared-modules.md).
- The module bench: `fxlab/` (Toys folds, ticks, One module, Plain). Its plan: `docs/plans/modulelab.md`.
- The desk's Feedback overview can read `docs/inventory-stack.json` (inventorylab is retired).
- Each adoption runs in that toy's own chat, one module at a time (`docs/code-health.md`).
