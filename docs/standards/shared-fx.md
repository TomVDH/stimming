# Shared FX: names and boundaries

Status: working standard · Bean: `stimming-irxv`

This note names the kinds of things in `shared/`. It does not require one file per visual effect, and it does not rename files.

## Words

| Word | Meaning | Example |
|---|---|---|
| **Shader** | GPU code. It can be a reusable function, a full pass, or a program with `main`. | `WATER`, `GLASS_RAIN`, `wtWaves()` |
| **Module** | A JavaScript or TypeScript file that exports code. This describes packaging, not purpose. Never a Shader bench page: that is a card. | `shared/water.js` |
| **Part** | A reusable shader or helper that contributes to an effect, but is not usually the whole player-facing look. | `glassrain.js` beads/runs; `bokeh.js` disc gather |
| **Effect** | A visual behavior a toy or runner uses. It may be one module or a composition of parts. "Shared effect" is the general word for any effect in `shared/`. | Wet pane; water surface; smoke lighting |
| **Pass** | One full-screen step of the frame: it reads one image and writes the next. | `gradePass`, `flarePass` |
| **Bundle** | A shared API that groups parts designed to work together. Bundles are the preferred fast path when a caller wants the complete behavior. Only a composition is a bundle; never call a single shader file one. | `wetglass.js`: `GLASS_RAIN` + `BOKEH` + pane composition; `waterscape.ts` |
| **Model** | One of two or more algorithms behind the same effect, picked by a row. | Foam model: Analytic, Field or Fluid; Sky: Scattering or Classic |
| **Layer** | An optional sub-effect that a bundle switches on. | Spindrift, the foam fluid in `waterscape.ts` |
| **Driver** | CPU-side values or motion that coordinate one or more effects. A "recipe" is a driver. | `daytime.js`, `weather.js`, `wetGlassMotion()`, `seaState()` |
| **System** | A deliberate combination of effects under one shared contract. Use this word for the whole coordinated behavior, not every related file. | Sky, sun, time and weather in an environment |
| **Runner** | Infrastructure that owns the frame and wires effects into it. | `environment.js` |
| **Kit** | A set of reusable pieces that are not an effect: infrastructure, UI parts or model parts. Never an effect, and never the shared effects as a whole. | `gl.js`, `detail.js`, the catalog kit, the near kit |
| **Copy** | A toy's own version of an effect that a shared module provides. | Caustic pool's Gerstner swell |
| **Signal** | A value that passes between modules, with one name, one unit and one form. | `sun`, `wind`, `cover` in `signals.ts` |

A file is always a module. It may export a part, a driver, a bundle, or infrastructure. These labels describe roles; they are not mutually exclusive and do not dictate the file layout.

Shader bench has its own words, in `GLOSSARY.md` under Shader bench: card (one page per effect or bundle), root, preset, call (an entry function only) and family. Code names keep their names: `isRoot()`, `DEV_WIRES` and `handRolled` do not change.

## Composition rule

Keep related parts independently usable when they have real users on their own. Provide a bundle when callers commonly need those parts together and the composition has a stable, useful contract.

Do not merge files only because their names share a topic. Do not split a working bundle into a parts bin just to make every shader independently selectable.

- A caller can use `GLASS_RAIN` for drops/runs alone.
- The wet-pane bundle combines `GLASS_RAIN`, `BOKEH` and the pane's view/scatter work. A caller that wants the complete pane should use that bundle.
- `weather(k)` coordinates values consumed by glass, water, precipitation, clouds and haze. It is a driver, not a replacement shader.
- `environment()` is a runner. It combines the scene and selected effects into a frame; it is not itself a sky or weather effect.

## How modules connect

Tom, 2026-12-24: "how do they click together? What is their interoperability? How to keep things optional as well". Plan and state: bean `stimming-sluc`. `tests/fx-standard.test.mjs` and `tests/system-skyweather.test.mjs` hold these rules.

```mermaid
flowchart LR
  D[Drivers: daytime, weather] -->|give signals| S[System: one set of signals each frame]
  S -->|take| A[Cloud deck]
  S -->|take| B[Sea]
  S -->|take| C[Rain, pane, the toy's own shaders]
```

### Signals

- `shared/signals.ts` lists every signal: its name, its unit and its meaning. Lengths are metres. Directions are unit vectors, y up. Wind is a flat vector in m/s.
- A driver gives signals. A module takes the ones it needs. No module reads another module.
- A module keeps its own inner names. Its front maps each signal to the module's own call or key. No file and no inner name changes for this.
- `fog` is always fog in the air. Mist on a pane is `paneMist`. Rain in the air is `rain`; rain on a pane is `paneRain`. Water on the ground is `wet`: it lags the rain.
- A new signal comes with the system that needs it, and with a driver that gives it.

### The front says how a module connects

Four optional fields of `FxSpec` (`shared/fx-spec.ts`):

| Field | Holds |
|---|---|
| `role` | `part`, `effect`, `bundle`, `driver`, `pass` or `runner`: the words above. |
| `takes` | The signals the module reads, each with its own call or key. |
| `gives` | The signals a driver provides. Only a driver gives. |
| `partners`, `needs` | The fronts it works with, and the few it cannot run without. |
| `of` | Only on a card's front that joins other fronts: their ids. The card's Wiring tab shows their wiring. |

### Systems

A system is a named set of modules that work together. Its file is `shared/system-<id>.ts`.

- A system file imports types, the core `system.ts` and `fxrows.js` only, never an effect. So a toy loads only the modules it uses.
- The toy makes its drivers and its modules, then joins them: `env.join({ clouddeck: deck, sea })`. Any subset joins. A module that is absent costs nothing and shows no Dev rows.
- A module with stable calls joins as its instance; the system holds one small adapter for it. A module with no instance joins as a function `(now, dt) => void`.
- Each frame the toy calls `env.to(seconds)`. The toy's own shaders read the same signals from `env.now`.
- `systemRows()` gives the Dev sheet: the system's root rows, then one group for each front the toy joined.
- A system says the code that brings each front in (`use`): a driver's import and option, a module's join line. The Wiring tab builds the code to copy from it.
- A system has a plain name for what it simulates: Sky and weather. Never a toy's name, never a technique's name. Its id is the name in lower case, joined.
- The first system is Sky and weather (`system-skyweather.ts`): drivers `daytime.js` and `makeConditions()`; modules Cloud deck, Sea, World precipitation and Pane drops. Guide: `docs/guides/weather.md`.
- The second system is Smoke, gas and fire (`system-smokefire.ts`; Tom, 2026-12-24: "Build it"): the same drivers; modules Fire, Jet exhaust, Billows and Explosion. It gives the wind and the place's light. The toy still steps each gas.
- The third system is the Picture chain (`system-picture.ts`; Tom, 2026-12-26: "Go on to step 10: Picture chain"): the passes between the scene and the screen. It says their order (`order`). It gives the key light to the lens lights, the toy's exposure to the grade, and `filming`: Film owns the grain while it draws. The toy still builds the passes.
- The fourth system is the Wet pane (`system-wetpane.ts`; Tom, 2026-12-26: "Wet pane"): driver `makeConditions()`; modules Pane drops and Simulated pane. It gives `paneWet`, the water a pane holds (it wets fast and dries slowly), and `paneSpeed`, the air's speed over it. The toy still draws the pane and the blurred scene behind it.
- The fifth system is the Sea (`system-seastate.ts`; Tom, 2026-12-26: "Do step 10 ... Sea"): driver `makeConditions()`; modules Sea, Water (the lake) and Block water (the diorama kit's). It gives `seaState`, how rough the water is (the storm, or the toy's own recipe), and `seaTime`, the water's clock at its own pace. A sea joins one system: here, or Sky and weather. The toy still steps and draws the water.
- A system may add signals of its own (`gives`). A chain says the order of its passes (`order`).
- A scene with two systems gives the first to the second (`from: env`), so the drivers move once.
- A new system needs two toys that wire the same modules by hand, its own bean and Tom's yes.

### Module shape

For a new module. An existing module keeps its calls.

- The factory takes `({ THREE, TSL, renderer }, options)` and returns `{ set(values), take(now, dt), step?(dt), draw?(), dispose() }`.
- `take()` reads the module's signals. A module with `take()` joins a system with no adapter.

### WebGPU first

Tom, 2026-12-24: "we are trying to target a web GPU first, and then we work down to WebGL. For pretty much everything that we're doing here."

- A new effect is written on WebGPU and TSL first. Its WebGL2 half comes second, from the same front.
- A card opens on its WebGPU backend when it has one.
- An effect with a WebGL2 half only is marked WebGL2 only on its card, until its WebGPU half exists.

## Sky, time and weather

These are related, but they are not one interchangeable shader:

| Responsibility | Current code | Why it remains distinct |
|---|---|---|
| Directional sky shading, palette, stars and haze | `sky.js` | Draws a sky and supplies a palette; usable without adopting one toy's full lighting setup. |
| Sun, moon, day/night, key light and lamps by hour | `daytime.js` | Supplies lighting and palette values; it does not draw the sky. |
| Weather values driven by a storm amount, with fog separate | `weather.js` | Coordinates several effects; it does not own their shader implementations. |
| One storm, fog, wind and clock for a whole scene | `conditions.ts` | Keeps clouds, rain, sea and flags in step. Guide: `docs/guides/weather.md`. |
| Rayleigh/Mie/ozone single scatter | `air.js` | A scattering part for a physically based atmosphere. |
| Physical atmosphere and its CPU-side lighting | `atmosphere.js` | A higher-level physical-sky model; it is a separate approach from `sky.js`. New work takes `ATMOSPHERE_MULTI`: every bounce, so sunsets go orange. |
| Sun/moon direction, phase, distance and rise/set | `sunmoon.js` | Date/place astronomy, not image shading. |

For a complete “time of day with scattering” experience, a toy may use these together. That alone is not a reason to fuse them. Add a higher-level facade only when at least two callers need the same combined contract and a reference toy proves it. The facade should compose the existing parts and leave their standalone APIs available.

## Current FX map

This is a role map, not a renaming list. The Shader bench is the visual test bed; a card may exercise a module directly or exercise a bundle.

| Role | Current modules | Notes |
|---|---|---|
| Pane and lens parts | `glassrain.js`, `bokeh.js`, `bokeh-tsl.ts`, `wetglass.js`, `wetglass-sim.ts`, `wetglass-tsl.ts` | `wetglass.js` is the composed wet-pane bundle; it is not a second drops implementation. `wetglass-sim.ts` is the Wet pane's Simulated model (Rain on glass); `wetglass.js` is its Analytic model. `glasslab/` compares pane variants. |
| Water and weather | `water.js`, `water-tsl.ts`, `ocean.ts`, `weather.js`, `precip.js`, `precipfield.js`, `precipfield-tsl.ts`, `fogvolume.js`, `fogvolume-tsl.ts`, `caustics.ts` | Screen rain/snow (`precip.js`) differs from world particles (`precipfield.js`). Weather coordinates values. `caustics.ts` lights a level floor under any water that gives a height and a slope; raw WebGL2 only. |
| Sky and light | `sky.js`, `sky-tsl.ts`, `daytime.js`, `air.js`, `atmosphere.js`, `sunmoon.js`, `clouds.js`, `clouddeck.ts`, `cloudnoise.js`, `skybake.js` | Distinct responsibilities and render models; document the contract before proposing a merge. |
| Lens | `lens-fx.ts`, `lens-styles.ts`, `lenslights.ts`, `starburst.ts`, `flare.js`, `flare-tsl.ts` | The front of everything the glass does. Film's stage draws it, with the Film look on or off (`glass: true`); a toy names its lights with `lensLights()`. A toy without Film pastes `flare.js`. |
| Colour grade | `grade-fx.ts`, `gradecolour.ts`, `gradecheck.ts`, `gradelut.ts`, `grade-gl.ts`, `grade-tsl.ts`, `tonemap.ts`, `aces2.ts`, `colourspace.ts` | Exposure, white balance, primaries, contrast, curves, split tone, saturation and tone mapping on both backends. Toys still load `output.js` and `grade.js`; adoption is toy by toy. |
| Light, smoke and post | `glow.js`, `smoke.js`, `grade.js`, `output.js`, `three-post.ts`, `three-post-tsl.ts`, `screenlight-tsl.ts`, `probegi.ts`, `raygi.ts`, `raygi-gl.ts`, `flashguard.js`, `flashguard-three.js` | Bounced light has three parts: `screenlight-tsl.ts` reads the frame and needs WebGPU; `probegi.ts` lights a still distance-field scene on raw WebGL2; `raygi.ts` lights the same kind of scene with traced paths and needs WebGPU; `raygi-gl.ts` hands that light to a WebGL2 toy. Some are shader parts; some are complete post chains or renderer-specific helpers. |
| World effects and models | `fire.js`, `oilfire.ts`, `jet.ts`, `gobo.js`, `rocket.js`, `tarp.js`, `vehicles/`, `megacity/`, `edgecity/` | Three.js/WebGPU models or systems; not all are GLSL shaders. |
| Wave optics | `photon2d.ts` | Light as waves on a flat grid: refraction, fringes and diffraction on its own WebGL2 canvas, live, with crests, pulses and both polarisations. The caller draws the medium and places the sources. |
| Matter and gems | `opal.js` | Play of colour in opal: a part with five stone presets, a cell table and a GLSL inside function. The caller draws the stone and the light. |
| Camera and sensor effects | `film.ts`, `film-tsl.ts`, `probecam.ts`, `probecam-tsl.ts`, `crtscreen.ts`, `burnin.ts`, `burnin-tsl.ts` | CPU look data/helpers and renderer passes. |
| Runners and support | `environment.js`, `gl.js`, `detail.js`, `devrows.js`, `motion.js`, `noise.js`, `volnoise.ts` | Infrastructure, control data, generic noise or texture generation; not player-facing effects by themselves. |

## Smoke, gas and fire by purpose

Tom, 2026-12-24: "we need to stanardize or break them in purpose-forward modules" and "this is a webgpu shader first". Pick by the job; build new smoke on the WebGPU column.

| Job | WebGPU | WebGL2 |
|---|---|---|
| Move the gas | `fluid3d-tsl.ts` | `fluid3d.ts` in a box, `fluid2d.ts` in a plane |
| Shape the lobes | `billows-tsl.ts`, with its light | `billows.ts` |
| Light the smoke | in `billows-tsl.ts` and `fire.js` | `smoke.js` |
| Put smoke and heat in | `sources-tsl.ts` | inside `explosion.ts` |
| Flames | `flame-tsl.ts` in smoke, `fire.js` alone | `oilfire.ts`; the fuel fire inside `explosion.ts` |
| Mist rings and shrouds | `mist-tsl.ts` | inside `explosion.ts` |
| Shock front, dust ring | `shockwave-tsl.ts` (flat ground) | `SHOCK_GLSL` in `explosion.ts`; `SLOPE_GLSL` for hills |
| Cloud that runs over the ground | `surge-tsl.ts` | `surge.ts` |
| Ready effects | `explosion-tsl.ts`, `fire.js`, `jet.ts` | `explosion.ts`, `smoke2d.ts` |

## Names

Name files for their specific responsibility, not the toy that first used them. Keep established names when the module's documentation makes the role clear. Do not rename a family in bulk to force a suffix scheme.

Two pairs deserve explicit labels in prose and Shader bench:

- `glassrain.js` = pane drops/runs part; `wetglass.js` = composed wet-pane bundle.
- `precip.js` = rain/snow shader on the image; `precipfield.js` = rain/snow particles in the world.

These are the naming risks found in this pass. The other names are sufficiently descriptive when their role is stated:

| Current name | What it provides | Clear Shader bench label |
|---|---|---|
| `glassrain.js` | Pane drops and runs | Pane drops |
| `wetglass.js` | Composed pane, blur and scatter | Wet pane |
| `precip.js` | Rain/snow drawn on the image | Screen precipitation |
| `precipfield.js` | Rain/snow particles in the world | World precipitation |
| `probegi.ts` + `raygi.ts` | Bounced light worked out from the scene, by probes or by rays | Scene GI |
| `screenlight-tsl.ts` | Bounced light, contact shade and reflections worked out from the frame | Screen-space GI and reflections |
| `probecam.ts` | The looks of space probes' cameras | Spacecraft camera |
| `three-post.ts` | Bloom, film grade and depth of field for three.js | None: the card is retired (Tom, 2026-12-26). Picture chain is the card for new work |
| `clouds.js` | Cloud light and shafts | Cloud light |
| `clouddeck.ts` | Volumetric cumulus deck | Cloud deck |
| `cloudnoise.js` | Cloud texture bake | Cloud noise |
| `noise.js` | General shader noise helpers | Noise utilities |
| `volnoise.ts` | Tiled 3D Perlin-Worley volume | Volume noise |
| `sky.js` | Sky shading, palette, stars and haze | Sky shading |
| `daytime.js` | Time-based sun, moon, key light, lamps and palette | Daytime lighting |
| `weather.js` | Shared storm/fog mapping | Weather mapping |
| `air.js` + `atmosphere.js` | Single-scatter component + physical-atmosphere model | Atmospheric scattering / Physical atmosphere |

These are display labels, not approved file renames. If names still cause mistakes after the contracts are documented, propose focused renames with callers and build outputs listed. A rename is a separate shared-code change, not part of this terminology note.

## Module front

Tom, 2026-12-19. Plan and state: `docs/plans/fx-front.md`. An effect gets its front in its family's step; until then `DEV_ROWS` holds its rows.

- Every shared effect exports one `<NAME>_FX` object, typed `FxSpec` (`shared/fx-spec.ts`): `id`, `group`, `defaults`, `rows`, and `backends` for a pair. `sections` puts the rows under headings, `names` turns a knob into a choice, `neutral` says where a knob leaves the picture alone.
- A default number is written once, in `defaults`. A row reads it from there.
- A WebGL2 and WebGPU pair is one effect with two backends. The front sits in one renderer-free file; both backends read it and take the same keys.
- The inside of a module is free: GLSL text, a pass or a factory.
- A file moves to TypeScript when it gets its front.
- A file that another file replaced is deleted. A file that waits for its first toy stays.

## Shader bench cards

Every card page has the same layout (Tom, 2026-12-24: "We need a proper standardization of how the layout of any of the card pages is. Including diagrams to kind of represent what's going on"):

| Place | Holds |
|---|---|
| Head | The card's name, its role, its family, and its backends with WebGPU first. |
| Picture | The effect on its scene, with Compare. |
| Tune | Module knobs, apart from bench knobs. |
| Wiring | A diagram: the drivers and signals it takes, the module, what it gives. Then its partners as links, its systems, its files for each backend, and the lines of code to copy. Facts from the front only; no written explanation. |
| Toys | The toys that use it, with their values. |
| Copies | With `?dev`: the toys' own copies. |

- One card per effect. A pair has a Backend switch. Two models of one effect are one card with a Model pick.
- A card shows only what a toy can use. A look that lives only in `shaderbench/` moves into the module or leaves the card.
- Every card has module knobs apart from lab knobs, Compare on the picture, and a Toys tab with data.
- A card opens on Albedo. Tom, 2026-12-21: "we need albedo straightend out as default scene". An effect that cannot be judged there keeps its own scene. No card opens on the dockyard, offers it or falls back on it now.
- The old harbour scene (the dockyard) retires completely. Tom, 2026-12-24: "Albedo is a standard scene for all of them ... We are retiring that old low poly harbor scene completely. Some of the shader cards will have their own individual little like scene, and that's okay." Until it is gone (bean `stimming-siye`), no card gains it, as a pick or as a fallback.
- Labels are technical. Tom, 2026-12-19: "THE LABELS IN ALL FX CARD PARTS WILL BE GOOD STANDARd, TECHNICAL AND NOT BE ANYTHING OTHER THAN THAT". Use the trade's own term: Lateral colour, not Colour fringe.
- Every card moves to the Dev sheet's style, one at a time. Tom, 2026-12-19: "also let's cean up the fx dcards knos -- follow the new dev menu style -- let's bring that standard in card per card as we continue". The card field is `sheet`; Film is the pattern.
- Every settings group has a Reset that sets it to neutral: the group then changes nothing. Tom, 2026-12-19: "allow all settings groups to be reset to a neutral default here -- this is a new standard going forward". A click on one knob's name does the same for that knob. A tick marks the module's default.
- A pick that brings its own settings shows them in one marked block under it. Tom, 2026-12-19: "when selecting modes and subcontrosl become available just for that mode -- highlight those controsl throughout the fx bench -- we'll take it one by one of ocurse".
- A control that a number cannot explain gets a figure: full width, stacked, drawn from the module's own maths (Tom, 2026-12-19: "small glyphs or graphs or diagrams for all controls here that need it and that can meaningfully, non-sloppily represesnt controls").
- `tests/fx-standard.test.mjs` holds these rules. Its exceptions list only gets shorter.

## Controls

Tom, 2026-12-24: "The controls need to be standardized. The information for the controls or the tooltips need to be clean, concise, non-sloppy."
Status: draft, 2026-12-24. Tom reviews the word list and the kinds. Cards move to it one family at a time (epic `stimming-sluc`).

| Kind | Use it for | Drawn as |
|---|---|---|
| Slider | A number | One row: label, track, value with its unit |
| Choice | One of a named set | Segments for four or fewer short names, else a stepper |
| Switch | On or off | A Choice with two names: Off, On |
| Preset | A set of values to try | A chip row |
| Scene | The test scene | The first chip row of the card, always named Scene |
| Backend, Run, Compare | The bench's own controls | The same row on every card |

A card uses these kinds only. A new kind needs its own bean and Tom's yes.

**Labels**
- Sentence case, three words or fewer, the trade's term.
- One idea has one label on every card:

| Idea | Label |
|---|---|
| How much of an effect, 0 to 1 | Strength |
| The level of a light | Intensity |
| The hour | Time of day |
| Darker corners | Vignetting |
| Dirt on the lens | Lens dirt |
| Curl in a fluid | Vorticity |
| Air speed | Wind speed |
| Film or sensor exposure | Exposure, in EV |

- One label has one range and one unit. Another range is another label.
- A label holds no unit. The value shows it: `12 m`, `3 m/s`, `40 %`, `15°`, `+1 EV`, `2×`.
- A share from 0 to 1 shows as a percentage, in steps of 1 %.

**Tips**
- One sentence, 100 characters or fewer. It says what the value does to the picture.
- No file name, no function name, no toy name, no repeat of the label.
- A slider's tip says what the ends mean when a number cannot: "0 is clear, 1 is overcast."
- Every option of a Choice has a tip. Every tip ends in a full stop.

**One source: the front**

Tom, 2026-12-24: "whatever a shader card offers or a setting offers, whatever is in the bench needs to propagate outward to the developer's settings. Also, the developer settings need to be tightly and very organizedly labeled."
- A module knob's label, range, step, default, tip, unit, option names, option tips, group and section stand in the front (`<NAME>_FX`), and nowhere else.
- The card and every toy's Dev sheet read them from the front: the card through `cards.js`, the toy through `fxRows()`. So a knob reads the same on the bench and in each toy.
- A card writes its own words only for its test scene's knobs (`lab`).
- A toy may narrow a module's rows (`only`) or its range (`range`). It never renames a row, rewrites a tip or regroups a module.
- A Dev group is named `<Module>` or `<Module>: <Section>`, from the front. A toy's own rows stand in groups named for the thing they move (Camera, Lamps, Scene), never in a module's group.
- A new knob on a module shows on its card and in every toy that uses the module, in the same commit.

**Groups**
- The module's groups come first, in the order light travels or the effect grows. Test scene is last.
- One name has one meaning on every card: Bloom, Depth of field, Motion, Wind, Light.

`tests/fx-standard.test.mjs` holds the tip length, the tip's words and the unit rule, with an exceptions list.

## Per-toy values and Dev rows

Tom, 2026-12-13: "ALL SHARED MODULES THAT COME INTO A TOY WILL HAVE THEIR PARAMETERS EXPOSED IN THE DEV MODE ... ONE CENTRAL SPOT -- per toy tweaks in toy, allow me to export the json or copy it so we can persist it in support tables for toy re: the shared fx".

- Every shared module has a group in `DEV_ROWS` (`shared/devrows.js`). A toy that uses the module shows that group in its Dev sheet with `moduleRows()`, or with `fxRows()` (`shared/fxrows.ts`) once the module has its front; Film has `filmRows()` in `shared/film-dev.js`.
- A toy's own values for a shared module live in one file: `shared/fx-presets.js`, `FX_PRESETS[toyId][module]`. A toy never keeps its own copy of these numbers.
- The order is: the module default, then `FX_PRESETS`, then the Dev row's stored value (Dev only). `fxPreset(toy, module)` reads the table. `makeFilm(gl, { toy })` and `makeToyFilm(TSL, GPU, renderer, { toy })` start from it. One Film group and one presets entry serve the WebGL2 and WebGPU renderers; Star Chart makes its WebGL2 Film with no `toy` and passes `filmValues()` to it each frame.
- Dev's `Copy FX` gives `{"<toy>": {"<module>": {key: value}}}`, ready to paste into `FX_PRESETS`. `Save` downloads it as `<toy>-fx.json`. A row counts when its id is `<module>.<key>` and the module is a `DEV_ROWS` key (`fxJson()`).
- Every Dev sheet has a total reset (Tom, 2026-12-19: "why does this dev menu not have a total reset option -- this is a new mandate for dev toys"). The shell draws it: `All Dev values`, Reset, then a second press to confirm. It removes the stored values of all the toy's Dev rows and reloads, so each value comes from the toy's defaults and `FX_PRESETS` again. Settings stay. A toy never draws its own, and a Dev row that saves its own value uses the key `stimming.<toy>.<row id>`.

## Intros

An intro always plays in Film, whatever the Look setting is. Tom, 2026-12-23: "intros always in film mode throughout the project". The live view then takes the Look setting. S 4417 b is the pattern (`setFilm` in `gasgiant/src/dive.ts`).

Text that lies in an intro's or a vignette's picture goes through Burnt-in titles (`shared/burnin-tsl.ts`), with one set of values for all its shots. Tom, 2026-12-23: "in some slides the text is seamlessly shaded intothe look -- others dont have that -- can we pleae, for the love of god standardize this".

## New shared effects

1. Find the reference implementation and identify the visual responsibility.
2. Decide whether the useful API is a part, a bundle, a driver, or a system. Keep it as small as the contract allows.
3. Prove the frame in a reference toy or bench card. For a parity port, use the shared rule: within 1/255 on a few pixels at most.
4. Add a card when it provides a useful isolated test; do not make a duplicate card for the same composition.
5. Add a new coordinated facade only after repeated callers establish the same need.

Tornado Alley’s funnel and Gas Giant’s cloud bands have not yet been assessed for extraction. Their source remains toy-owned until a separate audit proves the reusable boundary and preserves the reference look.
