# Shared FX: names and boundaries

How shared effects are named, how they join, and what a card holds. Steps to build one: `docs/build/shader-card.md`. How to use one, with code: `docs/reference/shader-bench.md`. Why a rule holds: `docs/decisions.md`.

## Use the shared effect

- Every shader, post pass, sky, water, weather, light, smoke, fire or film look is a shared module with a front and a card. No exception for "only this toy".
- Use the shared effect when it exists. Extend it in the module when it falls short, with a bean and Tom's yes. The toy only calls it.
- A toy's own version is a copy: debt to remove, never a pattern to repeat.
- A toy may override settings, presets and toggles. It never changes the module.
- Small smoke, fog, steam or cloud uses the shared smoke light (`shared/fire.js`, `volume()`; the smoke table below).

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

`tests/fx-standard.test.mjs` and `tests/system-skyweather.test.mjs` hold these rules.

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
- The systems that stand:

| System | File | Drivers | Modules | Gives |
|---|---|---|---|---|
| Sky and weather | `system-skyweather.ts` | `daytime.js`, `makeConditions()` | Cloud deck, Sea, World precipitation, Pane drops, Wet ground, Fog | The shared sun, wind, rain and haze |
| Smoke, gas and fire | `system-smokefire.ts` | The same | Fire, Jet exhaust, Billows, Explosion | The wind and the place's light. The toy steps each gas |
| Picture chain | `system-picture.ts` | The key light | Lens lights, grade, Film | The order of the passes, exposure, and `filming`: Film owns the grain while it draws. The toy builds the passes |
| Wet pane | `system-wetpane.ts` | `makeConditions()` | Pane drops, Simulated pane | `paneWet` and `paneSpeed`. The toy draws the pane |
| Sea | `system-seastate.ts` | `makeConditions()` | Sea, Water, Block water | `seaState` and `seaTime`. A sea joins one system only |

- A system may add signals of its own (`gives`). A chain says the order of its passes (`order`).
- A scene with two systems gives the first to the second (`from: env`), so the drivers move once.
- A new system needs two toys that wire the same modules by hand, its own bean and Tom's yes.

### Module shape

For a new module. An existing module keeps its calls.

- The factory takes `({ THREE, TSL, renderer }, options)` and returns `{ set(values), take(now, dt), step?(dt), draw?(), dispose() }`.
- `take()` reads the module's signals. A module with `take()` joins a system with no adapter.

### WebGPU first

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
| One storm, fog, wind and clock for a whole scene | `conditions.ts` | Keeps clouds, rain, sea and flags in step. Guide: `docs/build/weather.md`. |
| Rayleigh/Mie/ozone single scatter | `air.js` | A scattering part for a physically based atmosphere. |
| Physical atmosphere and its CPU-side lighting | `atmosphere.js` | A higher-level physical-sky model; it is a separate approach from `sky.js`. New work takes `ATMOSPHERE_MULTI`: every bounce, so sunsets go orange. |
| Sun/moon direction, phase, distance and rise/set | `sunmoon.js` | Date/place astronomy, not image shading. |

For a complete “time of day with scattering” experience, a toy may use these together. That alone is not a reason to fuse them. Add a higher-level facade only when at least two callers need the same combined contract and a reference toy proves it. The facade should compose the existing parts and leave their standalone APIs available.

## Smoke, gas and fire by purpose

Pick by the job; build new smoke on the WebGPU column.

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
| `three-post.ts` | Bloom, film grade and depth of field for three.js | None: the card is retired. Picture chain is the card for new work |
| `clouds.js` | Cloud light and shafts | Cloud light |
| `clouddeck.ts` | Volumetric cumulus deck | Cloud deck |
| `cloudnoise.js` | Cloud texture bake | Cloud noise |
| `noise.js` | General shader noise helpers | Noise utilities |
| `volnoise.ts` | Tiled 3D Perlin-Worley volume | Volume noise |
| `sky.js` | Sky shading, palette, stars and haze | Sky shading |
| `daytime.js` | Time-based sun, moon, key light, lamps and palette | Daytime lighting |
| `weather.js` | Shared storm/fog mapping | Weather mapping |
| `air.js` + `atmosphere.js` | Single-scatter component + physical-atmosphere model | Atmospheric scattering / Physical atmosphere |

These are display labels. A file rename is a separate shared-code change.

## Module front

An effect gets its front in its family's step; until then `DEV_ROWS` holds its rows.

- Every shared effect exports one `<NAME>_FX` object, typed `FxSpec` (`shared/fx-spec.ts`): `id`, `group`, `defaults`, `rows`, and `backends` for a pair. `sections` puts the rows under headings, `names` turns a knob into a choice, `neutral` says where a knob leaves the picture alone.
- A default number is written once, in `defaults`. A row reads it from there.
- A WebGL2 and WebGPU pair is one effect with two backends. The front sits in one renderer-free file; both backends read it and take the same keys.
- The inside of a module is free: GLSL text, a pass or a factory.
- A file moves to TypeScript when it gets its front.
- A file that another file replaced is deleted. A file that waits for its first toy stays.

## Shader bench cards

Every card page has the same layout:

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
- A card opens on Albedo. An effect that cannot be judged there keeps its own scene.
- Labels are technical. Use the trade's own term: Lateral colour, not Colour fringe.
- Every card wears the Dev sheet's style. The card field is `sheet`; Film is the pattern for groups.
- Every settings group has a Reset that sets it to neutral: the group then changes nothing. A click on one knob's name does the same for that knob. A tick marks the module's default.
- A pick that brings its own settings shows them in one marked block under it.
- A control that a number cannot explain gets a figure: full width, stacked, drawn from the module's own maths.
- `tests/fx-standard.test.mjs` holds these rules. Its exceptions list only gets shorter.

## Controls

The controls of a card and of the same module in a toy's Dev menu. Cards move to these kinds one family at a time (epic `stimming-sluc`).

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

- Every shared module has a group in `DEV_ROWS` (`shared/devrows.js`). A toy that uses the module shows that group in its Dev sheet with `moduleRows()`, or with `fxRows()` (`shared/fxrows.ts`) once the module has its front; Film has `filmRows()` in `shared/film-dev.js`.
- A toy's own values for a shared module live in one file: `shared/fx-presets.js`, `FX_PRESETS[toyId][module]`. A toy never keeps its own copy of these numbers.
- The order is: the module default, then `FX_PRESETS`, then the Dev row's stored value (Dev only). `fxPreset(toy, module)` reads the table. `makeFilm(gl, { toy })` and `makeToyFilm(TSL, GPU, renderer, { toy })` start from it. One Film group and one presets entry serve the WebGL2 and WebGPU renderers; Star Chart makes its WebGL2 Film with no `toy` and passes `filmValues()` to it each frame.
- Dev's `Copy FX` gives `{"<toy>": {"<module>": {key: value}}}`, ready to paste into `FX_PRESETS`. `Save` downloads it as `<toy>-fx.json`. A row counts when its id is `<module>.<key>` and the module is a `DEV_ROWS` key (`fxJson()`).
- Each module in the Dev sheet has its own Reset; it sets the rows back at once, with no reload.
- Every Dev sheet has a total reset. The shell draws it: `All Dev values`, Reset, then a second press to confirm. It removes the stored values of all the toy's Dev rows and reloads, so each value comes from the toy's defaults and `FX_PRESETS` again. Settings stay. A toy never draws its own, and a Dev row that saves its own value uses the key `stimming.<toy>.<row id>`.

- `DEV_WIRES` in `shared/devrows.js` holds a toy's own semantic controls: one row that drives several of a module's settings by a formula. `tests/devwires.test.mjs` checks each call.

## Intros

An intro always plays in Film, whatever the Look setting is. The live view then takes the Look setting. S 4417 b is the pattern (`setFilm` in `gasgiant/src/dive.ts`).

Text that lies in an intro's or a vignette's picture goes through Burnt-in titles (`shared/burnin-tsl.ts`), with one set of values for all its shots.
