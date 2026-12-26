# Guide: use the shader collection

Status: draft, 2026-12-24. Tom reviews. Bean `stimming-sluc`.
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

1. Open `shaderbench/`. Pick the card.
2. **Tune** shows the knobs. **Toys** shows who uses it and with which values.
3. **Wiring** shows what it takes, what it gives, its files, and the code to copy.
4. No card for the effect: ask the Shader bench chat (epic `stimming-sluc`). Never write a copy in the toy.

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
5. Add the card to `BENCH` in `shaderbench/cards.js`. Its knobs come from the front.
6. Register a `.ts` file in four places: `tools/build.mjs`, `shared/tsconfig.json`, root `tsconfig.json`, `.gitignore`.
7. `node --test tests/fx-standard.test.mjs` holds the rules.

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

## Checks

| Check | Command |
|---|---|
| Fronts, wiring, systems | `node --test tests/fx-standard.test.mjs tests/system-skyweather.test.mjs tests/system-smokefire.test.mjs tests/shaderbench-wiring.test.mjs` |
| Types | `npm run check` |
| The picture | The card in the in-app pane. Tom judges the look. |

## Which toys use which card

`docs/reference/shader-use.md` lists each card's toys, the toys that still hold their own copy, and how the cards combine in systems. Write it again with `node tools/stackaudit.mjs --write`, then `node tools/benchuse.mjs`.
