# Tilt maze source

| File | Role |
|---|---|
| `main.ts` | The entry: boot, resize, visibility, context loss |
| `setup.ts`, `state.ts` | Renderer and intro; loop state |
| `loop.ts`, `view.ts` | Frame loop and sleep; camera, haze, slow-frame step |
| `roll.ts`, `boards.ts`, `score.ts` | Pure: physics, layouts, clock and best |
| `tilt.ts`, `play.ts` | Input to board tilt; one turn of the ball |
| `env.ts` | The baked room for reflections |
| `scene/` | World, desk lamp, board, printed face, case, ball, wood, parts |
| `ui/` | The bar; the time, best and word |
| `qa.ts` | `window.__qa` under `?qa` |

- `roll.ts`, `boards.ts` and `score.ts` import no three.js, so `tests/` loads them.
- `ui/bar.ts` loads first and builds the first board.
- Every resize clears the canvas, so draw after it.
