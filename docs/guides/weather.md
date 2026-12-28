# Guide: give a toy weather

Status: draft, 2026-12-26. Tom reviews. Bean `stimming-vqjw`.
Start with [README.md](README.md), Every job, every time.

Tom, 2026-12-24: "I am still not confident that we properly got this done, over with and documented for re-use".
One state holds the storm, the fog, the wind and the clock. Every part of the scene reads from it. No part keeps a wind of its own.

```mermaid
flowchart LR
  S[Weather slider] --> C
  F[Fog slider] --> C
  T[scene clock] --> C
  C[makeConditions: one storm, fog, wind, clock]
  C -->|travel| D[clouds]
  C -->|wind| R[rain, snow, flags, smoke, flames]
  C -->|storm| W[sea]
  C -->|air: haze, fog, sun share| A[sky and fog]
```

## 1. Make the state

```ts
import { makeConditions } from '../../shared/conditions.js';
const wx = makeConditions({ storm: 0.2, fog: 0 });
```

| Option | Use it when |
|---|---|
| `direction` | The scene has no shared sea. With that sea, keep the default: it rolls down `SEA_WIND` and cannot turn. |
| `mean` | The wind is not `weather().wind`. Open sea: `mean: openSea`, which the fog stills. |
| `aloft` | The clouds' speed is not right for the place. It takes the mean wind and gives m/s at the clouds. |
| `air` | The scene reads storm and fog in its own way, as Albedo's bay does (`bayConditions()` in `shared/bay-light.ts`). |
| `gust` | The scene has gusts of its own, as Tarp wrap's storm swell. A factor round 1 at t seconds. |
| `time` | The clock does not start at 0. |

## 2. Feed it

- Weather slider: `wx.set({ storm })`. Fog slider: `wx.set({ fog })`.
- Each frame, before anything draws: `wx.to(seconds)`.

## 3. Read from it

| Part | Module | Call |
|---|---|---|
| Clouds | `clouddeck.ts`, `clouddeck-tsl.ts` | `deck.set({ cover: wx.air.clouds })`, `deck.move(wx.time, wx.travel)` |
| Rain, snow | `precipfield.js` | `move(dt, wx.wind(), pfRain(wx.air.air))` |
| Sea | `waterscape.ts` | `sea.set({ weather: wx.storm })` |
| Wet ground | `wetground.js` | `wx.wet` for `wdPool()` and `wdSoak()`, `wx.air.air` for `wdRipple()`. The ground wets in 5 s and dries in 12 s; `set({ wet })` places it at once |
| Pane drops | `wetglass.js`, `glassrain.js` | `wx.air.rain` sets the drops and `wx.air.fog` the mist; `wetGlassMotion().step(dt, speed)` slants the runs with the wind. The Wet pane system does both, and eases the drops: `docs/guides/shader-bench.md`, Wet pane |
| Fog as a volume | `fogvolume.js` | `wx.wind()` times the step moves `drift` for `fvSea()`; the key light and the sky fill go to `fvLight()` |
| Flags, smoke, flames | the toy | `wx.wind()` with gusts, `wx.steady()` without |
| Haze, fog, sun | `sky.js`, `bay-light.ts` | `wx.air.haze`, `fogD`, `fogH`, `sunK` |

See it run: the Sky and weather card on the Shader bench (`shaderbench/?m=skyweather`). The precipitation and pane switches show or hide those layers. Rain can wet the terrace even when the falling drops are hidden. The Wiring tab has a working pattern for a cloud deck.

### Tune the connected effects

The Weather card links to Sky and weather. Move a driven slider to hold it at **Manual**. Click **Manual** to resume **Auto**, or **Auto** to hold the present value. Storm and Fog keep manual edits. Loading a named preset replaces them. The master controls and fixed material settings have no mode button.

**Copy** on the system card and **Weather JSON** in East Van transfer the same `{ "skyweather": { ... } }` object. Use **Load** on the destination. Only manual overrides and fixed settings travel. Missing effects are ignored. Auto values use the receiving scene's recipe, including shelter and ground history. **Copy FX** includes the same settings under the toy name for `FX_PRESETS`.

```js
import { weatherSheet, weatherTuning } from '../shared/weather-tuning.js';
import { PRECIP_FX } from '../shared/precip-fx.js';
import { pfMotion, pfProfile } from '../shared/precipfield.js';
import { makeConditions } from '../shared/conditions.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';

const controls = weatherTuning([{ fx: PRECIP_FX }], { profile: pfProfile });
const v = controls.load({ storm: 0.45, fog: 0 });
const weather = makeConditions(), env = makeSkyWeather({ weather });
const move = pfMotion();
let tune;
function apply() {
  tune = controls.tune(v);
  weather.set({ storm: v.storm, fog: v.fog, tune });
}
const sheet = weatherSheet(controls, v, apply);
// Add sheet.rows to bar.dev. Call sheet.connect(ui) after initPage.
apply();
env.join({ precip: (now, dt) => {
  const drops = pfProfile(now.rain, tune);
  const travel = move(dt, now.wind, drops);
  // Pass drops and travel to the field.
} });
// Before drawing each frame: env.to(seconds).
```

Use a custom `air` recipe in both the controls and the conditions when the place shelters the wind. The shared open sea keeps its fixed bearing. East Van uses Water's ripple controls on the lane. Its Fog group uses the inlet's distances, in metres.

### Play a weather sequence

On **Sky and weather** or in East Van's **Weather** group, load **Passing shower**, **Fog rolls in** or **Squall line**. Open **Weather sequence** to change the timing.

1. **Storm** and **Fog** set the starting sky. **First sky** and **Second sky** set the next two pairs of values. The sequence returns to the start.
2. **Hold time** applies at each sky, including the start. **Fade time** applies to each change. The default cycle takes 30 seconds: three holds of 3 seconds and three fades of 7 seconds.
3. **Once** stops at the starting sky. **Loop** repeats. **Pause** holds the current Storm and Fog while clouds, rain and wet ground can keep moving. Pick Once or Loop to resume. **Off** rewinds. On the bench, the main Pause button stops the entire scene.

The targets drive only Storm and Fog. Auto follows the local recipe. A manual cloud cover, wind speed or fall intensity stays fixed. To see the full change, start with one of the three sequence presets. The JSON carries the starting sky, targets, timing and playback mode. Elapsed time and the water left by earlier rain stay with the scene.

```js
import { WEATHER_LOOKS, weatherTuning } from '../shared/weather-tuning.js';
import { makeConditions } from '../shared/conditions.js';
import { makeSkyWeather } from '../shared/system-skyweather.js';

const controls = weatherTuning([], { sequence: true });
const v = controls.load(WEATHER_LOOKS['Passing shower']);
const sample = controls.sequence(); // One clock for each view.
const weather = makeConditions({ storm: v.storm, fog: v.fog });
const env = makeSkyWeather({ weather });
// Join the scene's modules here.
function apply() {
  const sky = sample(v, 0) ?? v;
  weather.set({ storm: sky.storm, fog: sky.fog, tune: controls.tune(v) });
}
apply(); // Also call on each edit.
function frame(seconds, dt) {
  const sky = sample(v, dt);
  if (sky) weather.set(sky);
  env.to(seconds);
}
```

Use the scene's elapsed seconds and frame delta. Freeze both when the scene rests. A Dev sheet can call `sheet.sync(weather.wet, sky)` at a lower rate for the Auto readings. For a custom list of stops, `makeWeatherSequence()` in `shared/conditions.ts` accepts `step(dt, stops, fade, hold, loop)`. Each stop is a `{ storm, fog }` pair.

The time of day is not in this state. `makeSkyWeather({ day, weather })` in `shared/system-skyweather.ts` joins `dayClock()` from `daytime.js` to it, and `env.join()` gives both to each part. Volcano is the first toy on it: `volcano/day.js` has its own colours and sun path. For the real sun, use `sunmoon.js` and `atmosphere.js`.

## 4. Prove it

1. Add the toy to `TOYS` in `tests/conditions.test.mjs`. The test fails when rain, clouds and rollers part ways, or when a file calls `windAt()` itself.
2. Look in the pane at Weather 0.15, 0.5 and 1. The rain's slant and the clouds go to the same side.

## Where each toy stands

| Toy | On the state |
|---|---|
| Albedo, and its Shader bench scene | yes |
| Flare stack | yes, in `flarestack/src/sea/conditions.ts`: open sea, and clouds of its own |
| Tarp wrap | yes, in `tarpwrap/conditions.js`: a street with gusts of its own |
| Transit hub | yes, in `transit/src/conditions.ts`: rain and wet ground, no clouds. The hour comes through `makeSkyWeather()` |
| East Van, the alley | yes, in `eastvan/weather.js`: clouds first and rain after, fog on the inlet, a wet lane. The hour comes through `makeSkyWeather()` |
| Volcano | yes, in `volcano/conditions.js`: ash, clouds, haze and rain. The hour comes through `makeSkyWeather()`, in `volcano/day.js` |
