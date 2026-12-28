# Guide: build a diorama from the kit

Status: draft, 2026-12-25. Tom reviews. Bean `stimming-mgeh`.
Start with [README.md](README.md), Every job, every time.

Tom, 2026-12-25: "Yes, build the kit". The kit is `shared/diorama/`: all that a cut-open block of city needs and that is not the place itself.
A new diorama is built only on Tom's word (AGENTS.md, hard rule 14). Transit hub (`transit/`) is the first user and the example for each step. Its second place, Commercial–Broadway in Vancouver (`transit/src/broadway/`), is the second: a place from map data, with trains only.

```mermaid
flowchart LR
  P[stage, world, view] --> B[parts, cut, skin, curb]
  B --> F[solid: the block as a distance field]
  F --> L[soft, probes: lamps and bounced light]
  L --> R[shade, rays, puddle: traced shadows and mirrors]
  R --> G[light: patches every lit material]
  D[day, weather] --> G
  C[routes, crowd, people] --> R
  G --> O[loop, boot]
```

## What the toy gives, and what the kit gives

| The toy | The kit |
|---|---|
| Sizes in one pure file (`dims.ts`) | The parts, the walls that sink, the fade to the dark |
| The building: `box()`, `slab()`, `plate()` in its own files | One surface a tone, dry and wet |
| Where the lamps stand | Their light, with shadows |
| Lanes, timetable, who drives | `shared/trafficsim.ts` and `shared/vehicles/` |
| Floors, stops and gates | The ways over all floors, the crowd and its figures |
| Hours and storms to pick from | The sun, the exposure, the rain, the wet ground |

## 1. Page, scene and camera

```ts
export const STAGE = makeStage();
export const WORLD = makeWorld({ low, high, mid, sun, rear, values: fxValues(DAYLIGHT_FX, TOY) });
export const VIEW = makeView({ renderer, stage, camera, cam: CAM, floors: FLOORS, ends: ENDS });
```

`x` runs along the block, `y` is the height over the street, `z` comes to the viewer. All lengths are metres.

## 2. The block

```ts
export const PUDDLE = makePuddle({ renderer, scene, camera, fill, street: [0, 0, 0], values: fxValues(WETGROUND_FX, TOY) });
export const COVER = makeCover({ renderer, lo, hi });
export const CUT = makeCut({ dark, x0, x1, back, front, ways, high, highFront, storeys, earth });
export const SKIN = makeSkin({ renderer, wet: PUDDLE.uniforms, roofs: roofGlsl([], 0), top: 11, cover: COVER, paving });
export const BLOCK = makeParts({ scene, front, paint: k => CUT.paint(k, SKIN.dress), depth: CUT.depth });

BLOCK.box('road', x0, x1, -1.2, 0, z0, z1);
BLOCK.into('left', () => BLOCK.box('wall', x0, x0 + 0.6, -5, -1.2, z0, z1));
BLOCK.weld();
```

- `into()` sends parts to a kind. A `left`, `right`, `front` or `back` wall opens when it faces the camera. A `wire` casts no shadow.
- A solid box of 25 cm or more goes into the distance field by itself. Then it casts the long shadows and shades the rooms.
- `street` is the street's height at the origin and its climb a metre in `x` and in `z`. The puddles' mirror lies in that plane.
- `drains` in `makeSkin` is optional: a GLSL test on `p`, such as `'p.y > 10.0'`, for level parts where no puddle stands.
- `makeCover()` (`cover.ts`) draws the block once from above. Give it to `makeSkin`, `makeRain` and `makeLight`: then every roof keeps the rain off, however thin, and a deep trench gets wet too. Without it the rain walks through the distance field, and `roofGlsl()` names the thin roofs.
- Vehicles take `CUT.dress`, so that they fade past the block too.

## 3. The light

Transit hub's `src/scene/lit.ts`, `wet.ts` and `light.ts` hold the whole wiring, about 70 lines. The order matters:

1. `makeLit`, `makeFolk`, `makeSoft`, `makeProbes`, `makeRain`. These draw nothing yet.
2. `makeVehicles({ mirror })`: the rays need its boxes.
3. `makeShade`, `makeRays`, `makeLight`.
4. `boot()` calls `lightUp()` when all parts and vehicles stand.

Lamps come from `makeLamps({ scene, parts, paleOver })` (`lamps.ts`): `head()` for each, `build()` once, `source` for `makeSoft`, `flare` for `makeRays`, and `shine(lamps)` in the day's `tell()`. For lamps on the earth, pass `ground: CUT.ground`, set `earth` on each `head()`, and add them inside `parts.into('earth', …)`. A window that is lit at night is a part with the tone `glow`; its tint is the room's light.
Mountains behind the block come from `makeRidge({ scene, fill, outlines, back, mid, cover })` (`ridge.ts`): `outlines` from a height map (`transit/bake/ridge.py` writes them), `back` the compass heading of the block's back, and `cover` the clouds, so that the tops go in the rain. It needs no call for each frame.
Trees and bushes come from `makeTrees(parts)` (`trees.ts`). `parts.add()` takes a tint, so that no two have the same green.

Open water comes from `makeWater()` (`water.ts`): a harbour, a canal or a basin at any height. It takes three joins:

```ts
export const HARBOUR = makeWater({ renderer, scene, camera, key, fill, level, outline, again: () => LOOP.draw() });
makeRays({ ...place, puddle: HARBOUR.beside(PUDDLE) });   // its mirror, next to that of the street
makeLight({ ...place, effects: [HARBOUR] });              // its surface, once the light stands
makeSea({ weather }).join({ blockwater: HARBOUR });       // its waves; call to(seconds) each frame
```

A boat leaves a wake (`wake.ts`). Pass `boat: { long, wide, hull, cell }` to `makeWater()`, where `hull` is how far each hull lies from the middle line and `cell` the wake's texel in metres. Then call `HARBOUR.sail(trail)` when the boat has moved: where its middle was, the newest place first, each with its way, its speed and its age. An empty list takes the wake away.

## 4. People

```ts
export const ROUTES = makeRoutes({ floors: FLOORS, links: LINKS, crossings: ZEBRAS });
export const crowd = makeCrowd({ count, want, routes: ROUTES, stops, gates, walks });
export const FIGURES = makePeople({ scene, cut: CUT, folk: FOLK, crowd, count, more });
```

A floor is a test (`inside`) and the walls on it: `wall()`, `post()`, `round()`. Flights join two floors, and so do `stairs`: `{ a, b, ends, w }`, at any angle, walked and not ridden. `route()` finds the quickest way.
A floor with `rise(x, z)` slopes. A crossing with `dip` lies that far under the kerb; with none its road lies at height 0. `soft: true` lets people fade in and out at the gates, for a place whose ground ends there. The Vancouver place uses all three.
These files hold no three.js, so a Node test can walk the crowd for minutes: `tests/transit-crowd.test.mjs`.

## 5. Hour, weather and loop

```ts
export const WEATHER = makeWeather({ conditions: makeConditions({ storm }), uWet: PUDDLE.uniforms.uWet });
export const DAY = makeDay({ renderer, world: WORLD, lit, gi, lights, rays, cut: CUT, weather: WEATHER, hour, runs, front, pace, streets, tell });
export const LOOP = makeLoop({ toy: TOY, stage: STAGE, world: WORLD, view: VIEW, cut: CUT, film, rays, rain, weather: WEATHER, day: DAY, drive, still, people: FIGURES.draw });
boot({ stage: STAGE, world: WORLD, view: VIEW, loop: LOOP, lights, rays, grade, film, puddle: PUDDLE, begin, wet });
```

`front` turns the shared sun, so that its light falls on the open side at the hour that you choose.

## 6. Dev sheet

Each front gives its rows to `fxRows()`: Daylight, Block light, Traced shadows, Block screen light, Lamp shadows, Probe GI, Cutaway, Block surfaces, Wet ground, Puddle mirror, Block rain, Fountain, Block water, Far ridge, People. A toy's own numbers stand in `FX_PRESETS` (`shared/fx-presets.js`).
For shadows of people and vehicles from the street lamps, give `makeRays()` one more part: `lampshade: fxValues(LAMPSHADE_FX, TOY)`. The lamps come from `makeSoft()`.

## See each effect alone

Eleven Shader bench cards draw one small block (`shaderbench/blockbench.js`): [Cutaway](../../shaderbench/?m=cutaway), [Block surfaces](../../shaderbench/?m=blockskin), [Block light](../../shaderbench/?m=blocklight), [Traced shadows](../../shaderbench/?m=blockshade), [Block screen light](../../shaderbench/?m=blockscreen), [Lamp shadows](../../shaderbench/?m=lampshade), [Puddle mirror](../../shaderbench/?m=puddlemirror), [Block rain](../../shaderbench/?m=blockrain), [Fountain](../../shaderbench/?m=fountain), [Block water](../../shaderbench/?m=blockwater) and [Far ridge](../../shaderbench/?m=farridge).
That file is also the shortest whole diorama to copy the wiring from.

## Limits now

- WebGL2 only, on three.js 0.170 to 0.187. There is no WebGPU half yet (`stimming-wvxe`).
- The walls that sink lie square to the axes. For a place at an angle, turn the map until its cut lies along x, as `transit/bake/map.py` does. Boxes in the field may then lie at an angle (`boxesIn()`, `known()`).
- One street level: the mirror lies in one plane, level or sloped. Ground at another height gets wet, but mirrors only the sky. Open water at another height has a view of its own: `makeWater()` (`water.ts`).
- The distance field has cells of 60 cm. A bigger block costs memory: Transit hub's field is 14 MB.
