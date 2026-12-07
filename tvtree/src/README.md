# TV tree source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/tvtree/>.

## Load order

Six modules do work when they load, so their order is fixed.
The first import of each is the module before it (`// Load order: ...`). `main.ts` imports the last one.
The chain: `lib.ts`, `setup.ts`, `sound/audio.ts`, `screens/channels.ts`, `input.ts`, `acts.ts`, `main.ts`.
Every other module holds only functions and values; it reads chain values inside functions.
A new module that does work on load goes into the chain at its place.

## Modules

| Path | Holds |
|---|---|
| `lib.ts` | The channel library (`../channels.js`) and the eyes and cat channels |
| `setup.ts` | The bar spec, the panel, `run()`, reduced motion |
| `state.ts` | `state`: the values that more than one module writes |
| `util.ts`, `colour.ts` | Maths helpers; the palette and the set colours |
| `models/` | Geometry only: the tree and its surface, the lantern, shrubs, ground, backdrop, spark, cords |
| `models/tv/` | The sets: shared parts, one module per kind, materials, the focus ring |
| `models/tv/trials/` | Trial kinds; the viewer shows all, the tree deals all but the tall ones |
| `shaders/` | Every shader; plain chunks are `.glsl` files |
| `world/` | Physics, the layout on the branches, the sets in the scene, the scenery and its lights |
| `screens/` | Channels and power, the big picture, the eyes, the passed picture |
| `play/` | The lantern |
| `view/` | The camera and zoom, the channel atlas, the renderer and post, uploads, the gaze |
| `sound/` | The audio graph, and every voice |
| `loop.ts` | The frame loop and sleep |
| `input.ts` | Pointer, arrow keys, wheel and pinch |
| `acts.ts` | The bar acts and their keys |
| `main.ts` | The start, in idle slices |
| `viewer.ts` | The model viewer (`../viewer.html`): every model alone, on an orbit camera |

## Models

- A model builder returns geometry, a mesh or a group, and adds nothing to the scene.
- The backdrop, ground and shrubs take their shader material from `world/scenery.ts`.
- The set materials take a faint roughness grain from `shaders/grain.ts`; the sets carry no UVs.
- A TV kind is a `TvKind` in `models/tv/<kind>.ts`: a spec, a body, a topper, and optional details, legs and round.
- `buildSet(def)` builds any kind in `ALL_KINDS` from a `SetDef`. The viewer builds each kind with it.
- `ALL_KINDS` holds the tree's kinds and the trials. The tree deals from `TREE_POOL`: every kind except the `TALL` trials.
- The viewer imports no chain module except `lib.ts`: the toy's bar, sound and input stay out.

## Types and shaders

- Strict TypeScript. `npm run check` runs tsc on `tvtree/tsconfig.json`; it shows 0 errors.
- esbuild imports each `.glsl` file as text (`glsl.d.ts`).
- A shader that splices values with `${}` stays in TypeScript.
- The tree mesh worker gets `treeSurface` as source text, so `models/surface.ts` imports nothing.

## Rules

- A module writes only its own variables. A value that two modules write lives on `state`.
- The library contract belongs to the programmes work: `channels.js` exports, the 4 x 4 atlas of 160 x 120 tiles, and `channel()`.
