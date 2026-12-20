# Car wash source

TypeScript. `tools/build.mjs` bundles `main.ts` to `../dist/main.js`; `index.html` loads that bundle.
Run `npm run dev` from the repo root, then open <http://localhost:8000/carwash/>.
The dev server finds TypeScript toys when it starts: restart it once after a toy gains `src/main.ts`.

## Load order

The programs compile and the sign atlas paints when their modules load, so the order is fixed.
The first import of each module is the module before it (`// Load order: ...`). `main.ts` imports the last one.
A new module goes into that chain at the place it loads; never import a later module for its side effects.
Imports of later modules are fine for names used inside functions: the chain keeps them from loading early.
The chain runs: `util`, `bar`, `gl`, `place`, `state`, the shaders (`glass/shader`, `scene/`, `post/`), `gpu`, `signs`, `run/colour`, `run/car`, `view/camera`, `run/stations`, `run/wipers`, `run/strange`, `view/size`, `glass/rain`, `glass/step`, `run/lights`, `draw`, `sound/sound`, `loop`, `input`, `main`.

## Modules

| Module | Holds |
|---|---|
| `util.ts` | `clamp`, `mix`, `smooth`, `D2R` |
| `bar.ts` | The stage, the intro, the bar and its settings, the Dev rows, `STOPS`, `PAINTS`, `STRANGE`, `VIEW`, `LOOK`, `act`, `val()` |
| `gl.ts` | The canvas and context, `program()`, `linked()`, `target()`, `bindTex()`, `run()` |
| `place.ts` | The place in metres: the arches, the stations, the chain speed, the windscreen; the GLSL chunks `CONSTS`, `NOISE`, `GLASS_GL`, `PLACE_GL` |
| `state.ts` | `state`: the values that more than one module writes, with their types |
| `glass/` | `shader.ts`: the wash sim `SIM_FS`. `rain.ts`: the shared simulated pane, projected views and blade sweeps. `step.ts`: the glass maps' start and one sim step |
| `scene/` | `SCENE_FS` in six parts, joined in order by `scene.ts`: `common` (uniforms, ray helpers, tunnel light), `outside` (desert, lights, surface model, ground), `tunnel`, `lot`, `stations`, `pass` (`main()`) |
| `post/` | `shaders.ts`: down, lens, knee, final, copy. `pane.ts`: the wet glass `PANE_FS` |
| `gpu.ts` | The nine scene programs (`PASS_x`), the post programs, the bloom chain, the targets |
| `signs.ts` | The atlas of painted words and neon tubes, and the speedometer face |
| `run/` | `colour.ts` (palette, arch colours), `car.ts` (the car on the chain), `stations.ts` (brushes, `U`, focus, `stages()`), `wipers.ts`, `strange.ts`, `lights.ts` (failing lamps, moths) |
| `view/` | `camera.ts`: the seat, the sway, the establishing shot. `size.ts`: `detail()` and `resize()` |
| `draw.ts` | The sky by the hour, the scene uniforms, one frame's passes |
| `sound/sound.ts` | The kit, the beds, the motors, the cues, the strange cues |
| `loop.ts` | `wake()`, the frame loop, the fade, Proceed, the cut to the shot, the bar's sync, Dev Jump |
| `input.ts` | Pointer: click, drag on the wipers, the head turn; keys |
| `main.ts` | The first link and frame, the observers, the start |

## Types

- Strict TypeScript. `npm run check` runs tsc on `carwash/tsconfig.json`.
- `state.ts` types every shared field. `gl.ts` exports `Prog` and `Target`.

## Rules

- A module writes only its own variables. A value that two modules write lives on `state`.
- GLSL stays in template strings: it splices the shared chunks with `${}`.
- A cut in `SCENE_FS` falls between whole lines and outside an `#if` block.
