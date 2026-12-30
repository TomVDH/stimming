# shared/

Code every toy uses. A change here reaches every page.

## Before you edit

- A change here needs its own bean and Tom's yes before the edit. Commit hunks only.
- A change goes on a worktree and a PR, with `/code-review` before merge.
- One module at a time. A reference toy proves it first. Other toys adopt it in their own chats.
- A module that should give the same frame must give it: 1/255 on a few pixels at most.
- How effects are named and join: `docs/standards/shared-fx.md`. Steps to add one: `docs/build/shader-card.md`.

## Files

One line per module. Read the notes of the module you use, not of the others.
Knobs with ranges and defaults, for every card: `docs/reference/modules.md`. A new module gets a line here in the same commit; long notes go in its own file.

### Shell and UI

| File | What | Notes |
|---|---|---|
| `stim.js`, `stim.css` | The shell: `initPage`, the bar spec, settings, sound, load. Types and API: `stim.ts`; `stim.js` is generated. |  |
| `signal-doors.js` | Bar v5: trays with doors, grouped settings and help. `signal.ts` loads it for every bar. | [notes](../docs/reference/shared/signal-doors.md) |
| `intro.js`, `intro.css` | The intro, which is also the preloader. `?intro=<variety>` forces one. | [notes](../docs/reference/shared/intro.md) |
| `loadwatch.js` | A stored load step for heavy toys, so a load that died shows on the next open. | [notes](../docs/reference/shared/loadwatch.md) |
| `graphics.ts` | `makeGraphics()`: the Advanced graphics switches (GI, ambient occlusion, ray tracing, reflections). | [notes](../docs/reference/shared/graphics.md) |
| `nudge.ts`, `nudge.css` | One quiet hint line over a toy. Process: `docs/standards/nudges.md`. | [notes](../docs/reference/shared/nudge.md) |
| `slowtv.ts` | A left-alone toy goes calm, runs out and sleeps. A toy never writes its own idle timer. | [notes](../docs/reference/shared/slowtv.md) |
| `keycaps.js`, `keycaps.css` | Draws every key for help, nudges and the desk. | [notes](../docs/reference/shared/keycaps.md) |
| `glyphs.js` | Way-back glyphs, the full keyboard and the nudge icons. | [notes](../docs/reference/shared/glyphs.md) |
| `handles.ts` | On-stage selection handles: ring, turn knob, snap ticks, size grip, arc sliders. | [notes](../docs/reference/shared/handles.md) |
| `access.js` | Access glyphs, flags and tech tags from `toys.json`. |  |
| `cursor.js` | The drawn cursor, on trial. | [notes](../docs/reference/shared/cursor.md) |
| `cursors.css` | The cursor set as CSS tokens. `tools/cursors.mjs` writes it. No page loads it yet. | [notes](../docs/reference/shared/cursors.md) |
| `type.css` | Text roles for stage text (`tx-`). Rules: `DESIGN.md`. | [notes](../docs/reference/shared/type.md) |
| `reading.css` | Reading roles for the annex article and the credits page. Rules: `DESIGN.md`. | [notes](../docs/reference/shared/reading.md) |
| `fonts/` | The house fonts. `fonts/fonts.css` is the one font sheet. | [notes](../docs/reference/shared/fonts.md) |
| `catalog/` | The space band's card, article, size chart, zoom rail, clock and object switch. | [notes](../docs/reference/shared/catalog.md) |
| `menu/` | The live main menu and its icons. Rules: `docs/menu.md`. | [notes](../docs/reference/shared/menu.md) |
| `series/shots.js` | Series shots and `shotIcon()`. |  |
| `stills/`, `loops/` | Menu pictures and loops. Rules: `docs/menu.md`. |  |
| `cards/` | Share cards, one per main-shelf toy. `tools/sharecards.mjs` writes them. | [notes](../docs/reference/shared/cards.md) |

### How effects connect

| File | What | Notes |
|---|---|---|
| `signals.ts`, `system-skyweather.ts` | Every signal between modules, and the Sky and weather system: `makeSkyWeather()`. | [notes](../docs/reference/shared/signals.md) |
| `system.ts`, `system-smokefire.ts` | The core of every system, and Smoke, gas and fire: `makeSmokeFire()`. | [notes](../docs/reference/shared/system.md) |
| `system-seastate.ts` | The Sea system: `makeSea()` gives `seaState` and `seaTime`. | [notes](../docs/reference/shared/system-seastate.md) |
| `system-wetpane.ts` | The Wet pane system: `makeWetPane()` gives `paneWet` and `paneSpeed`. | [notes](../docs/reference/shared/system-wetpane.md) |
| `system-picture.ts` | The Picture chain: `makePicture()` holds the order of the passes. | [notes](../docs/reference/shared/system-picture.md) |
| `fx-spec.ts`, `fxrows.ts` | The type of a module's front, and `fxRows()`, which makes its Dev rows. | [notes](../docs/reference/shared/fx-spec.md) |
| `devrows.js` | Dev rows for the modules that have no front yet: `moduleRows()`. | [notes](../docs/reference/shared/devrows.md) |
| `devtree.ts` | Sorts flat Dev rows into scene, systems, modules and sections. Nothing calls it yet; the plan, step by step: `docs/plans/dev-sheet-tree.md`. | [notes](../docs/reference/shared/devtree.md) |
| `fx-presets.js`, `film-dev.js` | The one table of per-toy effect values, and Film's Dev rows. | [notes](../docs/reference/shared/fx-presets.md) |

### Renderer and support

| File | What | Notes |
|---|---|---|
| `backend.ts` | Picks and starts WebGPU or its WebGL2 backend: `forceGL()`, `startRenderer()`. Use it in every WebGPURenderer toy. | [notes](../docs/reference/shared/backend.md) |
| `gl.js` | Raw WebGL2 kit. Bismuth is the reference. |  |
| `environment.js` | Runner for a raw WebGL2 place: the toy gives `vec3 envScene(vec2 uv)`. |  |
| `flashguard.js`, `flashguard-three.js` | Stops broken light (NaN, overflow) before a blur spreads it. | [notes](../docs/reference/shared/flashguard.md) |
| `volnoise.ts` | A tiled 3D noise texture for clouds and smoke, WebGL2. | [notes](../docs/reference/shared/volnoise.md) |
| `volnoise-tsl.ts` | The same volume noise on WebGPURenderer. | [notes](../docs/reference/shared/volnoise-tsl.md) |
| `fluid2d.ts` | A 2D fluid on raw WebGL2. | [notes](../docs/reference/shared/fluid2d.md) |
| `fluid3d.ts` | A 3D gas on a grid, WebGL2. | [notes](../docs/reference/shared/fluid3d.md) |
| `fluid3d-tsl.ts` | The same 3D gas on WebGPU compute. Use this for new work. | [notes](../docs/reference/shared/fluid3d-tsl.md) |
| `surfaces.ts`, `surfaces-outdoor.ts` | Painted concrete, pavers, metal, steel and outdoor surfaces in TSL. | [notes](../docs/reference/shared/surfaces.md) |
| `surfaces-gl.ts` | The WebGL2 half of `surfaces.ts`. | [notes](../docs/reference/shared/surfaces-gl.md) |
| `figures.ts` | Flat people as upright cards. | [notes](../docs/reference/shared/figures.md) |
| `solidparts-tsl.ts` | `solidParts(TSL, scene)`: no colour work in the shadow pass for opaque parts. | [notes](../docs/reference/shared/solidparts-tsl.md) |
| `noisetable-tsl.ts` | `noiseTable(G, TSL)`: noise from a table, quick to compile on Windows. | [notes](../docs/reference/shared/noisetable-tsl.md) |
| `warmdraw.ts` | `compileTogether()`, `warmDraw()`, `lateParts()`: every shader compiles before it is drawn. | [notes](../docs/reference/shared/warmdraw.md) |
| `softcompile.ts` | `softCompile()`: Firefox and Zen keep the page moving while WebGL2 shaders compile. | [notes](../docs/reference/shared/softcompile.md) |
| `breath.ts` | `await breath()`: a long build lets the page draw between its steps. | [notes](../docs/reference/shared/breath.md) |
| `panelloop-tsl.ts` | `panelLoop(GPU, TSL, renderer)`: many area lights share one loop, so Windows compiles in half the time. | [notes](../docs/reference/shared/panelloop-tsl.md) |
| `lightloop-tsl.ts` | `loopLights()`, `lampLoop()`, `softTaps()`: plain lamps share one loop, and soft shadows take less code. | [notes](../docs/reference/shared/lightloop-tsl.md) |
| `sameshader.ts` | `sameShader(GPU, TSL, scene)`: plain materials share one shader. | [notes](../docs/reference/shared/sameshader.md) |

### Weather, sky and time

| File | What | Notes |
|---|---|---|
| `conditions.ts` | The scene's one storm, fog, wind and clock: `makeConditions()`. Guide: `docs/build/weather.md`. | [notes](../docs/reference/shared/conditions.md) |
| `weather.js`, `daytime.js`, `detail.js` | Drivers: `weather(k)` maps one storm amount to the values that effects read. | [notes](../docs/reference/shared/weather.md) |
| `weather-tuning.ts` | Weather rows for the Dev sheet: Auto, Manual and presets. | [notes](../docs/reference/shared/weather-tuning.md) |
| `daytime.js` | Sun, moon, palette, key light and lamps by the hour: `dayAt()`, `dayClock()`. | [notes](../docs/reference/shared/daytime.md) |
| `sunmoon.js` | Where the sun and moon stand for a date and a place. | [notes](../docs/reference/shared/sunmoon.md) |
| `atmosphere.js` | A physical sky from the ground, raw WebGL2 and CPU. | [notes](../docs/reference/shared/atmosphere.md) |
| `airmulti.js` | The table of light after two bounces or more, for the physical sky. | [notes](../docs/reference/shared/airmulti.md) |
| `atmosphere-tsl.ts` | The physical sky on WebGPURenderer, every bounce on. | [notes](../docs/reference/shared/atmosphere-tsl.md) |
| `atmosphere-gl.ts` | The same sky, baked to a small map for WebGL2. | [notes](../docs/reference/shared/atmosphere-gl.md) |
| `bay-light.ts` | Albedo's light recipe, for the toy and the bench. | [notes](../docs/reference/shared/bay-light.md) |
| `sky-tsl.ts` | The drawn sky (`sky.js`) on WebGPURenderer. | [notes](../docs/reference/shared/sky-tsl.md) |
| `skybake.js`, `cloudnoise.js` | Window seat's sky bake and cloud noise bake. | [notes](../docs/reference/shared/skybake.md) |
| `clouds.js` | Cloud light and shafts under clouds. | [notes](../docs/reference/shared/clouds.md) |
| `clouddeck.ts` | A volumetric cumulus deck, WebGL2. | [notes](../docs/reference/shared/clouddeck.md) |
| `clouddeck-tsl.ts` | The cumulus deck on WebGPURenderer. Use this for new work. | [notes](../docs/reference/shared/clouddeck-tsl.md) |
| `stormbase-tsl.ts`, `stormbase.ts` | A storm's lowered base, an optional part of the cloud deck. | [notes](../docs/reference/shared/stormbase-tsl.md) |
| `precipfield.js` | Rain and snow as particles in the world. | [notes](../docs/reference/shared/precipfield.md) |
| `precipfield-tsl.ts` | The same particles on WebGPURenderer. | [notes](../docs/reference/shared/precipfield-tsl.md) |
| `fogvolume.js` | Fog as a marched volume, WebGL2. | [notes](../docs/reference/shared/fogvolume.md) |
| `fogvolume-tsl.ts` | Rushing fog on WebGPURenderer. | [notes](../docs/reference/shared/fogvolume-tsl.md) |

### Water and glass

| File | What | Notes |
|---|---|---|
| `water.js`, `precip.js`, `sky.js`, `flare.js`, `glow.js`, `grade.js`, `output.js` | The simple shared GLSL effects in one row: lake water, screen rain, sky, flare, glow, grade, output. | [notes](../docs/reference/shared/water.md) |
| `water-tsl.ts` | Lake water on WebGPURenderer. | [notes](../docs/reference/shared/water-tsl.md) |
| `waterscape.ts` | The open sea, complete: `createWaterscape()`. Start here for a sea. | [notes](../docs/reference/shared/waterscape.md) |
| `ocean.ts` | A part of the sea: the wave spectrum and its FFT. | [notes](../docs/reference/shared/ocean.md) |
| `ocean-surface.ts` | A part of the sea: the surface mesh, its shader and the rollers. | [notes](../docs/reference/shared/ocean-surface.md) |
| `ocean-recipe.ts` | Flare stack's sea recipe. |  |
| `ocean-sky.ts` | A part of the sea: the sky it reflects. |  |
| `foamfluid.ts` | A part of the sea: foam as a flat fluid. | [notes](../docs/reference/shared/foamfluid.md) |
| `foamfield.ts` | A part of the sea: foam that stays on the water behind a crest. | [notes](../docs/reference/shared/foamfield.md) |
| `stormsea.ts` | A second sea engine, after Storm Passage (MIT). | [notes](../docs/reference/shared/stormsea.md) |
| `stormspray.ts` | Storm Passage's spray, copied as it is. | [notes](../docs/reference/shared/stormspray.md) |
| `spray.ts` | White clouds and drops where water strikes steel. |  |
| `crestspray.ts` | The old crest spray. Nothing imports it; use `seasplash.ts`. |  |
| `splash.ts` | A spray of torn plumes and drops, flown on the GPU. | [notes](../docs/reference/shared/splash.md) |
| `spraymask.ts`, `tex/` | The spray mask picture that the plumes use. |  |
| `seasplash.ts` | Breaking crests, spindrift and impact spray for the sea. | [notes](../docs/reference/shared/seasplash.md) |
| `wetground.ts`, `wetground-fx.ts` | Puddles, soaked ground and rain rings, both backends. | [notes](../docs/reference/shared/wetground.md) |
| `glassrain.js`, `wetglass.js`, `bokeh.js` | Drops on a pane, disc blur, and the complete wet pane, GLSL. | [notes](../docs/reference/shared/glassrain.md) |
| `wetglass-sim.ts` | The wet pane, simulated: drops that land, merge and run. | [notes](../docs/reference/shared/wetglass-sim.md) |
| `wetglass-tsl.ts` | The simulated wet pane on WebGPURenderer. | [notes](../docs/reference/shared/wetglass-tsl.md) |
| `caustics.ts` | Light that moving water gathers on a floor, raw WebGL2. | [notes](../docs/reference/shared/caustics.md) |
| `pollen-fx.ts`, `pollen-tsl.ts`, `pollen.ts` | Yellow dust that floats on water, both backends. | [notes](../docs/reference/shared/pollen-fx.md) |

### Smoke, fire and blasts

| File | What | Notes |
|---|---|---|
| `billows-tsl.ts` | Round smoke lobes with their light, on WebGPU. Use this for new work. | [notes](../docs/reference/shared/billows-tsl.md) |
| `billows.ts` | The WebGL2 lobes, with no light. | [notes](../docs/reference/shared/billows.md) |
| `smoke.js` | Fire's smoke light in GLSL. Whiteout is the reference. | [notes](../docs/reference/shared/smoke.md) |
| `sources-tsl.ts` | What a blast puts into a WebGPU gas. | [notes](../docs/reference/shared/sources-tsl.md) |
| `flame-tsl.ts` | Fire inside smoke on WebGPU. |  |
| `mist-tsl.ts` | White rings and shrouds round a blast on WebGPU. |  |
| `shockwave-tsl.ts` | The shock front and its dust ring on WebGPU. |  |
| `explosion-tsl.ts` | Explosion, complete, on WebGPU. | [notes](../docs/reference/shared/explosion-tsl.md) |
| `explosion-drive.ts` | Explosion's timelines, with no renderer. | [notes](../docs/reference/shared/explosion-drive.md) |
| `explosion.ts` | Explosion, complete, on WebGL2. | [notes](../docs/reference/shared/explosion.md) |
| `surge-tsl.ts`, `surge.ts` | A dense cloud that runs over the ground: ash, snow or dust. Both backends. | [notes](../docs/reference/shared/surge-tsl.md) |
| `fire.js` | Fire and smoke on WebGPU. Fire is the reference. |  |
| `oilfire.ts` | An oil flame and a black plume for WebGL2. | [notes](../docs/reference/shared/oilfire.md) |
| `jet.ts` | Jet exhaust with shock diamonds and steam, on WebGPU. | [notes](../docs/reference/shared/jet.md) |
| `smoke2d.ts` | Billowing smoke in one vertical plane, raw WebGL2. | [notes](../docs/reference/shared/smoke2d.md) |

### Light and shadow

| File | What | Notes |
|---|---|---|
| `screenlight-tsl.ts` | Bounce light, contact shade and reflections from the frame, on WebGPURenderer. | [notes](../docs/reference/shared/screenlight-tsl.md) |
| `probegi.ts` | Bounced light by probes in a still scene, raw WebGL2. | [notes](../docs/reference/shared/probegi.md) |
| `raygi.ts` | Bounced light by path tracing, on WebGPU compute. | [notes](../docs/reference/shared/raygi.md) |
| `raygi-gl.ts` | Hands the path-traced light to a WebGL2 toy. | [notes](../docs/reference/shared/raygi-gl.md) |
| `bakedlight-tsl.ts` | Light worked out in Blender, with live levels for each lamp group. | [notes](../docs/reference/shared/bakedlight-tsl.md) |
| `reflectprobe-fx.ts`, `reflectprobe-tsl.ts` | Chosen materials mirror the real scene round one place. | [notes](../docs/reference/shared/reflectprobe-fx.md) |
| `farlights-fx.ts`, `farlights-tsl.ts` | Lamps and beacons kilometres away, as points of light. | [notes](../docs/reference/shared/farlights-fx.md) |
| `gobo.js` | The shadow of leaves in the sun, as a light mask. | [notes](../docs/reference/shared/gobo.md) |
| `gobo-boat.js` | A boat's rail and gulls as sun shadows, for `gobo.js`. | [notes](../docs/reference/shared/gobo-boat.md) |

### Picture: film, lens, grade

| File | What | Notes |
|---|---|---|
| `film.ts`, `film-tsl.ts`, `film-gl.ts` | Film: frame rate, shutter, grain and finish, both backends. `makeToyFilm()`, `makeFilm()`. | [notes](../docs/reference/shared/film.md) |
| `lens-fx.ts` | Lens: everything the glass does. Film draws it. The model front for a card. | [notes](../docs/reference/shared/lens-fx.md) |
| `lens-styles.ts` | The Lens card's 14 named flares. | [notes](../docs/reference/shared/lens-styles.md) |
| `lenslights.ts` | A toy's own lights that flare: `lensLights()`. | [notes](../docs/reference/shared/lenslights.md) |
| `starburst.ts` | The diffraction pattern of an aperture, simulated. | [notes](../docs/reference/shared/starburst.md) |
| `lens.ts`, `stock.ts`, `filmcam-gl.ts`, `filmcam-tsl.ts` | Film's inner lens and medium stage. A toy never loads it. | [notes](../docs/reference/shared/lens.md) |
| `flare.js` | The flare as GLSL, for a toy without Film. | [notes](../docs/reference/shared/flare.md) |
| `flare-tsl.ts` | The same flare on WebGPURenderer. | [notes](../docs/reference/shared/flare-tsl.md) |
| `grade-fx.ts`, `gradecolour.ts`, `gradecheck.ts`, `gradelut.ts`, `grade-gl.ts`, `grade-tsl.ts` | Colour grade: exposure to tone curve, both backends. | [notes](../docs/reference/shared/grade-fx.md) |
| `tonemap.ts`, `aces2.ts`, `colourspace.ts` | The grade's maths: tone curves and colour spaces. | [notes](../docs/reference/shared/tonemap.md) |
| `bokeh-tsl.ts` | Disc blur on WebGPURenderer. | [notes](../docs/reference/shared/bokeh-tsl.md) |
| `three-post.ts` | Depth of field, bloom and film grade for three.js on WebGL2. | [notes](../docs/reference/shared/three-post.md) |
| `three-post-tsl.ts` | The same passes on WebGPURenderer. | [notes](../docs/reference/shared/three-post-tsl.md) |
| `operatorcam.ts` | A hand-held camera: sway, snap zoom, late pan, focus hunt. | [notes](../docs/reference/shared/operatorcam.md) |
| `probecam.ts`, `probecam-tsl.ts` | The looks of space probes' cameras. | [notes](../docs/reference/shared/probecam.md) |
| `burnin.ts`, `burnin-tsl.ts` | Titles that look photographed with the picture. | [notes](../docs/reference/shared/burnin.md) |
| `crtscreen.ts` | A phosphor tube behind dusty glass, raw WebGL2. | [notes](../docs/reference/shared/crtscreen.md) |

### Models, worlds and matter

| File | What | Notes |
|---|---|---|
| `vehicles/` | Cars, buses, trams, trains and ships. One page holds the notes on all its files. | [notes](../docs/reference/shared/vehicles.md) |
| `diorama/` | The kit for a cut-open block of city. Guide: `docs/build/diorama.md`. One page holds the notes on all its files. | [notes](../docs/reference/shared/diorama.md) |
| `megacity/` | A procedural megacity. | [notes](../docs/reference/shared/megacity.md) |
| `edgecity/` | A finished city of white slabs. | [notes](../docs/reference/shared/edgecity.md) |
| `airframe.ts` | A twin-engine jet built in code. | [notes](../docs/reference/shared/airframe.md) |
| `tarp.js` | A site tarp on a scaffold, in GLSL. | [notes](../docs/reference/shared/tarp.md) |
| `star/` | The star kit in TSL: starlight, noise, tone. | [notes](../docs/reference/shared/star.md) |
| `litter-fx.ts`, `litter-tsl.ts`, `litter.ts` | One fallen leaf, twig or petal up close, both backends. | [notes](../docs/reference/shared/litter-fx.md) |
| `opal.js` | Play of colour in opal. | [notes](../docs/reference/shared/opal.md) |
| `photon2d.ts` | Light as waves on a flat grid. | [notes](../docs/reference/shared/photon2d.md) |
| `trafficsim.ts` | Traffic on lanes, pure maths. | [notes](../docs/reference/shared/trafficsim.md) |
| `space-sound.ts` | Choir voices and songs for the space band. | [notes](../docs/reference/shared/space-sound.md) |

## Code

- The shell, the live menu and new modules are strict TypeScript: edit the `.ts`, never a generated `.js`. Older JavaScript carries `// @ts-check` and JSDoc on its exports. Build rules: `docs/standards/typescript.md`.
- `stim.js` imports culori by the importmap URL, so it loads once.
- Quality: High renders at the screen's pixel ratio (up to 3) with no budget; Standard keeps each toy's caps. A new quality choice clears the slow-frame step.

## Shell (Signal Stim, Signal)

- Spec: `docs/reference/bar.md`. Every page with a `bar` spec gets it; no toy sets a flag. Rules for a toy: `docs/standards/controls.md`.
- `signal-core.js` holds the bar's state with no markup: the handles `initPage` returns, the keys, the stored values. `signal.js` and `signal.css` draw it. `signal.js` builds from `signal.ts`: edit the `.ts`. The Dev sheet's Reset clears all Dev rows through `forgetRows()` in the core.
- Any control on any page (bar, sheet, lab, desk, overlay) is a real `sg-` part from `signal.css`. It needs a `.sg-ui` scope, which sets `--h`, `--ink` and the font. Never hand-copy a part (`DESIGN.md`, The Lab Voice Rule).
- Check 1280 px, 375 x 812 and 812 x 375.
- The Accessibility group (Access, Calm) follows the toy's `a11y` flag in `toys.json`: `full` shows it in Settings, `partial` in the Dev sheet, `none` or no flag nowhere.
- Settings holds what a player may want. Builder tuning goes in `dev: [...]` rows, shown with `?dev`.
- `?dev` also skips the pre-play gate and the phone notice; `?phone` still forces the notice.
- The pre-play gates are parked: `GATES_PARKED` in `access.js` makes `gatesOn()` false, so no gate shows. Unparked, a gate opens only when `stimming.access` is `on`.
- The footer's switch reads "Reduced UI Motion" (`accessToggle()` in `motion.js`). It writes `stimming.access`; on, the site runs in reduced motion.
- The bar has no workbench. A change of look is tried on a small toy, such as Pop field.

## Intro

- The intro is the preloader. `progress(part)` runs 0 to 1 and never goes back. The intro lifts on its `ready` promise.
- `stage(name)` puts `libs` at 0.3, `build` at 0.5, `first-frame` at 0.95. `buildSteps(n)` gives a `step()`.
- `toyLoad({ id, steps })` is one call for a toy's load: it starts the intro, names the steps, and lifts the intro on `ready()`, on `fail(err)` with the `.fail` line, or after 10 s of visible time with no finished step. Until `ready()` an uncaught error is a failure. `busy(promise)` puts the `progress` cursor on the stage for a build in play. Star Chart is the reference.
- The load line shows only when the toy still loads 10 frames after the titles open. It fills in 6 frames when ready.
- The flash sequence takes no breathing or pulsing parts. Boxes, lines, cuts and steps only.
- The logo's centre (`--origin`) never moves at any intro beat.
- Reduced motion: no creep, no sheen; a still line and "Loading" after 1.2 s.
- The overlay's failsafe is 10 s.
- A look is a variety with `look`, `style`, optional `stack` and `fonts`. Every look shares the base beats. The desk's Intro tab tunes them.
