# Guide: use the shader collection

Status: draft, 2026-12-26. Tom reviews. Bean `stimming-sluc`.
Start with [README.md](README.md), Every job, every time. The rules are in `docs/standards/shared-fx.md`; this page shows the steps and the code.

Tom, 2026-12-24: "an immensely clean and reusable collection of shaders for the creation of these type of dioramas".

```mermaid
flowchart LR
  D[Drivers: Daytime, Weather] -->|signals| S[System: Sky and weather]
  S -->|cover, travel, light| C[Cloud deck]
  S -->|storm| W[Sea]
  S -->|wind, rain| P[World precipitation]
  S -->|pane rain, mist| G[Pane drops]
  S -->|env.now| T[the toy's own shaders]
```

## The words

| Word | What it is | Where |
|---|---|---|
| Module | One shared effect, with its own file | `shared/<name>.ts` |
| Front | The module's data: knobs, defaults, role, wiring. No renderer. | `shared/<name>-fx.ts`, `<NAME>_FX` |
| Signal | One named value that passes between modules, with one unit | `shared/signals.ts` |
| Driver | A module that gives signals: the hour, the weather | `daytime.js`, `conditions.ts` |
| System | A named set of modules that work together. Each one is optional. | `shared/system-<id>.ts` |
| Card | A module's page on the bench | `shaderbench/?m=<card>` |

## 1. Find the module

1. Open `shaderbench/`. It opens on the home: the five systems with their drivers and modules, then every card by family. Pick the card there or in the picker (`/` opens it; type a name, a role or a backend, then Enter or the arrow keys); `?m=<card>` opens one. On a card, All modules on the facts line goes back. The bar has two switches: WebGPU or WebGL2 for the page, and Dev (the Copies tab and the developer facts). Each loads the page again, so the knobs go back to their start values. On the facts line, the family and the systems open their place on the home, and the toy counts open the Toys tab. More holds this guide, the weather guide, the references, the standard and the other benches. While a card loads, its name stands over the picture; if it does not load, Try again loads it again.
2. No card for the effect: ask the Shader bench chat (epic `stimming-sluc`). Never write a copy in the toy.

### Read a card

| Part | What it shows |
|---|---|
| Facts line | The role, the family, the backends, and how many toys use it |
| Picture | The module on Albedo, the standard scene, or on the card's own scene |
| **Tune** | The knobs, in groups. A lit name is a knob off its default; a click on the name resets it. A tick marks a toy's value. |
| Compare | Two sides: Default, Knobs, Effect off, or a toy. Drag the line. |
| **Toys** | Each toy that loads the module, and the values it passes. A click on a row loads that toy's values. |
| **Wiring** | A diagram of what the module takes and gives, then its partners, its files and the code to copy |

A card in the Systems family shows a whole system on one scene. Sky and weather (`?m=skyweather`) has the root rows, [weather presets and manual overrides](weather.md#tune-the-connected-effects), and switches for precipitation and pane drops. Its Wiring tab draws the system: the drivers above, the modules below. Picture chain (`?m=picture`) has a switch for the grade, Film and the lens. Wet pane (`?m=wetpane`) joins one pane at a time, the drawn one or the simulated one.

The same facts as text, for every card: `docs/reference/modules.md`.

## 2. Use one module alone

A module needs only its own import. Its values come from its front.

```js
import { CLOUDDECK_FX } from '../shared/clouddeck-fx.js';
import { makeCloudDeckTSL } from '../shared/clouddeck-tsl.js';
import { fxValues } from '../shared/fxrows.js';

// The toy's stored values, on top of the module's defaults.
const DECK = fxValues(CLOUDDECK_FX, 'mytoy');
const deck = makeCloudDeckTSL(THREE, TSL, renderer, { skyAt });
deck.set(DECK);
```

For the Clouds card's Storm base model, pass the part when you build the deck. The centre is an x,z position in km. `deck.move()` turns the wall and carries the folds with the wind.

```js
import { STORMBASE_FX } from '../shared/clouds-fx.js';
import { makeStormBase } from '../shared/stormbase-tsl.js';

const stormBase = makeStormBase(TSL, { centre: [0, -4], radius: 1.8 });
const deck = makeCloudDeckTSL(THREE, TSL, renderer, { sky, skyAt, stormBase });
deck.set({ ...DECK, ...fxValues(STORMBASE_FX, 'mytoy') });
```

With your own WebGL2 march, define `vec2 sbNoise(vec3 p)` before `STORM_BASE` from `shared/stormbase.js`. It reads smooth noise and Worley cells from one tiled volume. Bind `stormBaseUniform(values)` to `uStormBase`. Subtract `sbFold(windShiftedXZ, offsetFromUpdraft, seconds)` from the distance for both the eye and the light. `sbWall(offset / radius, turn)` gives the share of `wallDrop(values, base, strength)` at a point. `wallProfile(x / radius, z / radius, turn)` gives the same share on the CPU. Tornado alley uses it where walls overlap.

**Edge light** controls the folds. **Updraft rim** controls the sunlit outline independently. The deck applies it to the lowered wall. A host with a funnel can use `stormBase.updraftRim(q, xr, ray, sun, od, phase)` in TSL or the following in raw WebGL2:

```js
gl.uniform1f(uniforms.uStormRim, values.updraftRim);
```

```glsl
sunL += sunColour * sbUpdraftRim(q, xr, ray, sun, od, phase);
```

`q` is the horizontal offset from the local axis. `xr` is the distance in local radii. `ray` points from the eye and `sun` toward the sun, both unit vectors in the same frame as `q`. Pass the optical depth toward the sun and the forward phase at the sample. Apply the material colour and haze afterwards.

### Baked light

For a still part under still lamps. Blender works out the light; the toy sets each lamp group's level and colour live.

```js
import { BAKEDLIGHT_FX } from '../shared/bakedlight-fx.js';
import { loadBaked, makeBakedLight } from '../shared/bakedlight-tsl.js';
import { fxValues } from '../shared/fxrows.js';

const pack = await loadBaked(THREE, './shop.bin.gz');
// The names are the pack's. from is the middle of a group's lamps: bumps lean to it.
const baked = makeBakedLight({ THREE, TSL }, { groups: { street: { from: [-11.6, 7, 5.5] }, sky: { sky: true } } });
baked.set(fxValues(BAKEDLIGHT_FX, 'mytoy'));

const material = new THREE.MeshBasicNodeMaterial();
material.colorNode = albedo.mul(baked.light({ shares: baked.shares(pack), normal }));
// Only with Screen-space GI, on WebGPU.
material.mrtNode = baked.bounce(albedo);
scene.add(new THREE.Mesh(pack.geometry, material));

// On a change.
baked.level('street', { colour: sodium, k: 0.8 });
baked.level('sky', { colour: above, ground: below, k: 0.3 });
```

- `pack.surface` gives each vertex a surface number: the toy gives it a colour.
- `baked.take(env.now)` reads `lamps`, one level for all the lamp groups, and `ambient`, the sky's colour. Leave it out when the toy sets each level.
- A flat wall keeps its light in an image: `loadSheet()`, then `baked.sheet(map, pack.head, at)` in place of `shares()`.
- A baked surface shows no live shadow. It can throw one: `mesh.castShadow = true`.
- To make a pack: `tools/bakedlight/README.md`.

## 3. Use modules together: a system

The system gives each joined module its signals, each frame. A module that the toy does not join is not loaded.

```js
import { makeSkyWeather } from '../shared/system-skyweather.js';
import { dayClock } from '../shared/daytime.js';
import { makeConditions } from '../shared/conditions.js';

// The drivers. Leave one out and its signals are absent.
const wx = makeConditions({ storm: 0.2, fog: 0 });
const env = makeSkyWeather({ day: dayClock({ hour: 18.3 }), weather: wx });

// Any subset. An instance joins as itself. A part with no instance joins as a function.
env.join({
  clouddeck: deck,
  sea,
  precip: (now, dt) => rain.step(dt, now.wind, RAIN, camera),
});

// Each frame, before anything draws.
env.to(seconds);

// The toy's own shaders read the same signals.
const { sun, keyColour, haze } = env.now;
```

- A slider sets a driver, never a module: `wx.set({ storm })`.
- [Weather sequences](weather.md#play-a-weather-sequence) drive Storm and Fog on the scene clock. Try **Passing shower** in Sky and weather.
- Working example: `volcano/main.js` (`env.join`) and `volcano/day.js` (a place's own day driver).
- The weather state on its own: [weather.md](weather.md).

### Smoke, gas and fire

One call gives the wind and the place's light to a fire, a jet, a smoke column and an explosion.

```js
import { makeSmokeFire } from '../shared/system-smokefire.js';

// A scene with Sky and weather gives that system, so the drivers move once.
const air = makeSmokeFire({ from: env });
// With no other system, give the drivers: makeSmokeFire({ day, weather }).

air.join({ explosion: ex, fire });

// Each frame, after env.to(seconds).
air.to(seconds);
// The toy still steps each gas on its own clock.
ex.move(dt);
```

- Fire and Jet exhaust get the wind. `windGain` sets its push for each m/s.
- Billows and Explosion get the key light's direction and colour and the sky's light. Explosion gets the wind too.
- Smoke works out its shade again only when the light moved by a visible step.
- Each module has its own scale of brightness. A toy's own light replaces the staged one: `makeSmokeFire({ from: env, light: now => ({ dir, sun, sky }) })`.

### Picture chain

The passes between the scene and the screen. The toy builds them, in this order:

| Step | Pass | Card |
|---|---|---|
| 1 | Depth of field | Bokeh |
| 2 | Bloom, before the tone curve | Glow |
| 3 | Grade, in scene light | Bloom, grade and depth of field, or Colour grade |
| 4 | One tone curve, to display colour | Colour grade |
| 5 | Shutter, finish, lens and medium | Film, Lens |

`PICTURE.order` holds the same order. The system gives three things the passes must agree on:

```js
import { makePicture } from '../shared/system-picture.js';
import { lensLights } from '../shared/lenslights.js';

const flares = lensLights(() => film, 'mytoy');
// camera: the key light flares where this camera sees it.
// exposure: the toy's own recipe, in stops.
const pic = makePicture({ from: env, camera, exposure: now => -0.6 * now.day });

pic.join({ film, lens: flares, colour: grade, post3: toyGrade });

// Each frame, after env.to(seconds).
pic.to(seconds);
// After the toy's own flares.put() calls.
flares.done();
```

- **Key light to the lens.** The sun, or the moon at night, is the lens light `key`. Fog and cloud dim it. Its style and size stand in `FX_PRESETS[toy].flares.key`. `lensGain` scales it.
- **Exposure to the grade.** With a recipe, the grade's exposure follows it. With none, the grade keeps its own.
- **Film owns the grain.** While Film draws, the grain of `filmGrade()` is 0. It comes back when Film stops. `pic.now.filming` says the same to the toy's own grade.
- Every part is optional. A toy with Film alone joins Film alone.

### Wet pane

The water on a window. The toy draws the pane and the blurred scene behind it. The system says how wet the pane is and how fast the air moves over it.

```js
import { makeWetPane } from '../shared/system-wetpane.js';
import { wetGlassMotion } from '../shared/wetglass.js';

const motion = wetGlassMotion();
// speed: the air's speed over the pane in m/s. Absent, it is the wind's.
// rain: the rain that reaches this pane. Absent, it is the weather's.
const pane = makeWetPane({ from: env, speed: () => train.speed, rain: now => now.paneRain * (1 - tunnel) });

pane.join({ glass: motion });      // the analytic pane: wgPane()
pane.join({ wetglass: sim });      // the simulated pane: createWetGlassSim()

// Each frame, after env.to(seconds).
pane.to(seconds);
const { paneWet, paneMist } = pane.now;   // wet and fog for wgPane(), with motion.flow and motion.m
```

- **`paneWet`.** The pane rain, eased: the pane wets in 1.2 s and dries in 4 s (`wetIn`, `dryOut`).
- **`paneSpeed`.** In m/s. It slants the runs of the analytic pane and blows the drops of the simulated one.
- **The simulated pane.** It takes drops a second: 30 of rain and 260 of spray at a pane rain of 1 (`rates`). Its wind is the speed over 15 m/s, to 1.6 at most. `side` says where the air comes from. `reduce` passes reduced motion on.
- Every part is optional. A toy with one pane joins one pane.

### Sea

The state of the water, open sea or lake. The toy steps and draws the water. The system says how rough it is and what time it shows.

```js
import { makeSea } from '../shared/system-seastate.js';

// state: the toy's own sea state, 0 to 1. Absent, it is the storm.
// pace: the water's clock against the scene's.
const water = makeSea({ from: env, state: now => 0.6 * now.storm, pace: 0.6 });

water.join({ sea });      // the open sea: createWaterscape()
water.join({ water: now => { time = now.seaTime; swell = now.lakeSwell; chop = now.lakeChop; sets = now.lakeSets; rings = now.rings; } });   // the lake: wtWaves() and wtRings()

// Each frame, after env.to(seconds).
water.to(seconds);
sea.step(dt * 0.6, camera);
```

- **`seaState`.** 0 is calm, 1 is a full storm. A sheltered bay or a wind knob is the toy's `state` recipe.
- **The open sea.** It gets a new state only when it moves by 0.01 (`grain`): each `set()` builds the spectra again.
- **The lake.** Its slopes, its grouping and its rain rings are the weather's own. Fog calms them.
- **`seaTime`.** The lake's clock. The open sea keeps its own clock: step it at the same pace.
- **One system for a sea.** A sea in this system does not also join Sky and weather: both would set its weather.

## 4. Show the knobs in the toy's Dev sheet

Every shared module in a toy shows its rows under `?dev` (AGENTS.md, Direction).

```js
import { fxRows } from '../shared/fxrows.js';
import { WEATHER_FX } from '../shared/weather-fx.js';

const rows = [
  // A driver's root row: one slider for the whole scene.
  ...fxRows(WEATHER_FX, WEATHER, (_k, v) => wx.set({ storm: v }), { only: ['storm'], persist: false }),
  // A module's own group.
  ...fxRows(CLOUDDECK_FX, DECK, () => deck.set(DECK)),
];
```

`systemRows(SKYWEATHER, fronts, values, onChange)` builds the same list for a whole system: root rows first, then one group per joined front.

## 5. Add a module

1. Bean, and Tom's yes (rule 3). Read `docs/standards/shared-fx.md`.
2. Write the front first, WebGPU first:

```ts
// shared/haze-fx.ts
import type { FxSpec } from './fx-spec.js';

const D = { amount: 0.4, height: 600 };

export const HAZE_FX = {
  id: 'haze', group: 'Haze', defaults: D,
  role: 'effect',
  // Signal: the module's own call that takes it.
  takes: { haze: 'set({ amount })', key: 'light(dir)' },
  partners: ['weather', 'daytime'],
  neutral: { amount: 0 },
  rows: [
    // key, label, low, high, step, default, tip
    ['amount', 'Amount', 0, 1, 0.01, D.amount, 'Light lost per km, as a share of full haze.'],
    ['height', 'Height', 50, 3000, 10, D.height, 'In m. Haze thins to nothing above it.'],
  ],
  backends: { webgpu: 'haze-tsl.js', webgl2: 'haze.js' },
} as const satisfies FxSpec;
```

3. Write the module: `({ THREE, TSL, renderer }, options)` in, `{ set, take(now, dt), step?, draw?, dispose }` out. With `take()`, it joins a system with no adapter.
4. A signal that does not exist yet: add it to `shared/signals.ts`, with a driver that gives it.
5. Add the card to `BENCH` in `shaderbench/cards.js`. Its knobs come from the front. Add its module file to `FX` in `tools/stackaudit.mjs`.
6. Register a `.ts` file in four places: `tools/build.mjs`, `shared/tsconfig.json`, root `tsconfig.json`, `.gitignore`.
7. `node --test tests/fx-standard.test.mjs` holds the rules.
8. Write the references again: `node tools/stackaudit.mjs --write`, then `node tools/benchuse.mjs` and `node tools/benchdocs.mjs`.

## 6. Add a system

A system needs two toys that wire the same modules by hand, its own bean and Tom's yes.

```ts
// shared/system-<id>.ts imports types, system.js and fxrows.js only, never an effect.
export const SKYWEATHER = {
  id: 'skyweather', name: 'Sky and weather',
  drivers: ['daytime', 'weather'],
  modules: ['daytime', 'weather', 'clouddeck', 'sea', 'precip', 'glass', 'wetground', 'fog'],
  roots: ['daytime.hour', 'weather.storm', 'weather.fog'],
  use: { clouddeck: ['env.join({ clouddeck: deck });'] /* one entry per module */ },
} as const satisfies FxSystem;
```

Add it to `SYSTEMS` in `shaderbench/wiring.js`. Its modules' cards then show it on their Wiring tab. A card whose file is `system-<id>.js` shows the whole system there: the drivers above, the modules below.
Such a card joins a module when its switch goes on, and loads the module's files then (`throughSkyWeather()` in `shaderbench/scenes/throughgl.ts`).

## Checks

| Check | Command |
|---|---|
| Fronts, wiring, systems | `node --test tests/fx-standard.test.mjs tests/system-skyweather.test.mjs tests/system-smokefire.test.mjs tests/system-picture.test.mjs tests/system-wetpane.test.mjs tests/system-seastate.test.mjs tests/shaderbench-wiring.test.mjs` |
| Types | `npm run check` |
| The module reference | `node tools/benchdocs.mjs --check` |
| The picture | The card in the in-app pane. Tom judges the look. |

## Reference

| File | What | Written by |
|---|---|---|
| `docs/reference/modules.md` | Every card: files, backends, role, signals, systems, knobs with range, default and tip | `node tools/benchdocs.mjs` |
| `docs/reference/shader-use.md` | Which toys use which card, and own copies still in toys | `node tools/benchuse.mjs` |
| `docs/reference/bench-cards.md` | Notes on single cards: scene, picks, figures | by hand |

`docs/reference/shader-use.md` lists each card's toys, the toys that still hold their own copy, and how the cards combine in systems. Write it again with `node tools/stackaudit.mjs --write`, then `node tools/benchuse.mjs`.
