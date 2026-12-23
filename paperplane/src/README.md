# Paper plane source

| File | Holds |
|---|---|
| `main.ts` | Boot |
| `setup.ts`, `state.ts` | Stage, renderer, intro; shared values |
| `glide.ts` | Folds, glider, flick and throw; no three.js |
| `hand.ts`, `loop.ts`, `view.ts` | Pointer, frame loop, follow camera |
| `ui/bar.ts` | The bar |
| `ui/tally.ts` | The distance label and the best |
| `scene/world.ts` | Scene, camera, sky light |
| `scene/atrium.ts` | Loads the parts of the room, then builds the shared boxes |
| `scene/textures.ts`, `materials.ts`, `env.ts` | Canvas pictures, shared materials, reflections |
| `scene/parts.ts` | Instanced boxes and the mirrored copies |
| `scene/floor.ts`, `offices.ts`, `lamps.ts`, `hall.ts`, `garden.ts` | Floor, office wall, lamps, ends and gallery, benches and trees |
| `scene/plane.ts` | The paper plane and its pose |
