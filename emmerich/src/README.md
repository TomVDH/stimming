# Emmerich Simulator source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/emmerich/>.

## Modules

| Folder | Holds |
|---|---|
| `main.ts` | Boot: renderer, state, controls, first world, loop |
| `app/state.ts` | `App`: what every part shares, with its types |
| `app/build.ts` | The first world, a new one, Reset |
| `app/views.ts` | Makes and frees the views of one world |
| `app/water.ts` | Switches between the three seas |
| `app/frame.ts` | The loop, one frame, the canvas size, sleep |
| `app/quality.ts` | The Detail tier and the automatic resolution |
| `app/look.ts` | Live look setters: sea colour, shade, edge, lens |
| `sim/` | The village and what happens to it |
| `geom/` | Shapes as plain arrays |
| `engine/` | The quality tiers |
| `view/` | What draws it; `aqua/` is the New sea, `fxstyles/` the blast looks |
| `ui/` | The bar, the trays, the settings, the sound |
| `config/` | Default settings and the shipped blast looks |
| `qa.ts` | `window.__qa`, the test hooks |

## One frame

1. `app/frame.ts` runs the ticks that are due; `sim/` changes the world.
2. Each view in `app.views` reads the world in `sync()`.
3. The pipeline draws the picture; the bar updates.

Views never write to the world. A drop goes through `app.trigger`, which reads `sim/objects.ts`.

## Types

- Strict TypeScript. `npm run check` runs tsc on `emmerich/tsconfig.json`; it shows 0 errors.
- Each module exports the types other modules read. `App` lives in `app/state.ts`.
- `view/view.ts` says what a view must have. `view/tsl.ts` names the shader node types.
- `view/internals.ts` holds the casts for three.js fields that its typings leave out.

## Rules

- `sim/` and `geom/` stay pure: no three.js, no clock, no random. A test checks it.
- `view/threepatch.ts` loads first in `main.ts`; it patches three.js before a material builds.
- A settings row lives once, in `ui/settings.ts`. `ui/barrows.ts` decides where it shows.
- A view without `reset()` makes Reset rebuild the world, which is slow. Give each view one.
