# FX lab: six test scenes

Status: active (Tom's yes, 2026-12-19) · Bean: `stimming-nbht` (parent `stimming-vmj5`)

## Context

Tom, 2026-12-19: "albedo is going to be our default scene -- scrap the low poly things -- way too busy and cluttered". And: "develop at least 5 nice, useful set-up scenes. good fidelity, good use of shaders and materials which can go back into the shader lab. Let's keep the scenes themselves light for export -- let's play with what we have."

At the start, 13 cards filmed a low-poly dockyard. It hides what an effect does. The result we want: six clean scenes, each built to show certain effects, the same picture on WebGPU and WebGL2, and their best shaders usable by toys.

## Tom's decisions (2026-12-19)

1. **Albedo is the default:** the whole place (city, 24 h sky, clouds, weather, fog) with a calm bay. The storm sea stays on the Ocean card.
2. Albedo gets a white terrace in front, so one frame has near, middle and far. The bare skyline is a second view.
3. Beside it: East Van alley, Still life, Gallery, Planet, Polder road.
4. One source per scene, the same picture on both backends.
5. Code-made, plus our own Blender bakes up to 1 MB a scene. No downloads.
6. Albedo and Polder road run 24 hours. Alley is always night, with dry to wet. Still life and Gallery have lights to turn and dim. Planet has the star's angle.
7. Three set views a scene; the same camera moves everywhere; drag to look and wheel to zoom, within limits.
8. One natural mover a scene, with a speed knob.
9. New shared effects, each with a card: Wet surface, Surface materials, Physical sky and Cloud deck for WebGPU, Planet air.
10. A card opens on its best scene and offers only those that suit.
11. The test chart and the test room stay. Dockyard and quay go together, when the last card has moved.
12. Albedo is built first. It opens at 17:10: low sun just out of frame, scattered cloud.

## The scenes

| Scene | What it shows | Picture | Mover | Starts from |
|---|---|---|---|---|
| **Albedo** | Sky, clouds, grade, tone mapping, haze | White roof terrace 60 m up: railing, wall edge, lamp, one red pipe. Bay, then the white city with flat colour accents | Ferry | `shared/edgecity/`, `albedo/src/{city,island,sky}.ts`, its street file |
| **East Van alley** | Glow, flare, night film, reflections, rain on glass | Cracked wet asphalt, poles and loose wires, bins, one lit back door with a neon sign, one parked car, lamps back to 300 m, skyline | Car with tail lights | Wire and pole layout of `wires/`, `shared/cars.js`, lamps in `shared/megacity/near/street.js` |
| **Still life** | Close focus, film stocks, colour, contact shade | Fruit bowl, filled wine glass, candle, cloth on walnut, dark backdrop, one soft light | Slow turntable; the flame | `beer/src/scene/glass.ts`, `cauldron/src/things/candle.ts`, fruit and cloth new |
| **Gallery** | Bounce light, reflections, leaf shadows, light shafts, straight lines | Board-marked concrete, tall slots of sun, polished floor, white plinth, one smooth stone | Pendulum lamp | New; baked bounce light from Blender |
| **Planet** | Flare, grain on black, exposure, probe cameras | Dark limb, thin lit air, the star just behind it, a moon, stars | Moon | `planetarium/src/world/{airshell,airtables,sun}.ts` |
| **Polder road** | Fog, weather, smoke, cloud shadow | Straight road, poplars every 40 m as a ruler for fog, ditches, far farm with a chimney | Van | `crossroads/src/place.ts` |

Correction: I told Tom that East Van Alley would save work. It saves design, not code. The toy is raw WebGL2 and draws no reusable meshes, so the alley's geometry is new.

Before I model the alley, fruit, gallery or poplars I open reference photos (Bing Images).

## Design

### Approach

Each scene is written once in TSL for three 0.186.1 `WebGPURenderer`, which runs on WebGPU and on its own WebGL2 backend. Raw GLSL cards read that WebGL2 frame by its texture handle.

Two other ways fall away:
- GLSL and TSL twins of each scene: two copies to keep equal.
- Standard materials only: one source, but no wet ground, sky or clouds worth judging.

### One contract, `shaderbench/scenes/types.ts`

```ts
make(kit: { THREE, TSL, renderer }): LabScene
LabScene {
  id, group, environment, fog, backgroundNode
  knobs                      // rows for the lab's own group: hour, wet, weather, light
  lights                     // by name: where, colour, strength, shape; the flare reads these
  views { wide, medium, close }  // eye, target, fov, and the limits of look and zoom
  mover { speed, at(t) }
  set(values), update(dt, camera), prepare(renderer, camera)   // prepare: mirror, cloud march
  ready, dispose()
}
```

- A scene gives linear light with no tone mapping, so every effect gets an honest frame.
- It draws on change. Moving parts run only while Play runs.

| New file in `shaderbench/scenes/` | Job |
|---|---|
| `types.ts` | The contract |
| `index.ts` | The list: name, which cards suit it, its import |
| `shoot.ts` | Draws a scene into a half-float colour and depth target; hands raw GL textures to GLSL cards |
| `camera.ts` | Views, limits, and the moves Sweep, Pan, Track, Orbit, Hand (rates from `shaderbench/filmbench.js`) |
| `<scene>.ts` | One scene each |
| `spike.html` | One scene alone, with backend, view and knob pickers. `noindex`; my page until a card takes the scene |

**Albedo's depth:** it spans 0.3 m to 30 km, too much for one depth buffer. City, bay and sky draw first with a 20 m near plane, as in the toy. The terrace draws over that as `backgroundNode`. To an effect, the city is at infinity.

### Shared effects

Each has its own bean, a module front (`FxSpec`), a card and Tom's look before it lands in `shared/`.

| Module | What | Serves |
|---|---|---|
| `atmosphere-tsl.ts` | WebGPU half of `atmosphere.js`, same numbers | Albedo, Polder; Sky card |
| `clouddeck-tsl.ts` | WebGPU half of `clouddeck.ts`, with its ground shadow | Albedo, Polder; Clouds card, Deck model |
| `wetsurface.ts` | Dry to damp to puddled ground, rain rings | Alley, Polder, terrace; new card |
| `surfaces.ts` | Steel, painted metal, concrete, plaster, walnut, cloth; wear, scratches, dust | All but Planet; new card |
| `planetair.ts` | The lit air at a planet's edge, from Planetarium | Planet; new card |

- The last three start as TSL. Their WebGL half comes with the first WebGL toy that takes them.
- Physical sky and Cloud deck are part of `stimming-iqo7`; its card work waits for them.
- `sky-tsl.ts`, `water-tsl.ts` and `precipfield-tsl.ts` are read, never edited. The bay is `water-tsl.ts` with three's `reflector()` mirror.

### Which card opens where

| Scene | Cards |
|---|---|
| Albedo | Daytime, Sky, Clouds, Weather, Grade, Tone mapping |
| East Van alley | Glow, Lens, Film, Flash guard, Three post, Precip, Glass rain, Wet surface |
| Still life | Bokeh, Surface materials |
| Gallery | Screen light, Gobo lit wall |
| Planet | Probe camera, Planet air |
| Polder road | Weather, Fog volume, Smoke |

Also in the pick: Albedo on every picture card; the test chart on Film, Lens, Grade and Tone mapping; the test room on Screen light. Ocean, Water, Fire, Jet exhaust, Rushing fog, CRT, Opal, Photon2D and Volume noise keep their own.

## Steps

Each step has a child bean and ends with Tom's look in the pane. The next step waits for his yes.

1. **Contract and proof.** `types.ts`, `shoot.ts`, `camera.ts`, `spike.html` with a plain test object. Proves that `film-gl.js` can read the frame of three's WebGL2 backend on a shared context. If not, I stop and tell Tom.
2. **Albedo**, shown in three looks:
   - a. City, terrace, haze and physical sky at 17:10
   - b. Bay with the city mirrored, ferry, night lamps, weather and fog
   - c. Cloud deck and its shadows
3. **First hook-up.** Film and Lens offer Albedo, agreed with the session that owns those files. It takes over as default there when Tom says so. Done for Film, Lens, Grade and Bokeh (stimming-kkk5), then Glow, Three post, Daytime, Smoke, Glass rain and Precip (stimming-r4y2; Tom, 2026-12-21: "we need albedo straightend out as default scene").
4. **East Van alley** with Wet surface. Its card comes with it.
5. **Still life** with Surface materials.
6. **Gallery** with the bake.
7. **Planet** with Planet air.
8. **Polder road.**
9. **Close.** The last cards move. After Tom's yes, delete together: `stages.js`, `diorama.js`, `diorama/`, `stage.js`, `stagesky.js`, `spike-stage.html`, `spike-diorama.html`, `tools/diorama-export.py`. Update `shaderbench/AGENTS.md`, `docs/standards/shared-fx.md` ("a card opens on the dockyard") and `docs/plans/fx-front.md` (decision 7).

**Earlier beans these scenes replace**

| Bean | What happens |
|---|---|
| `stimming-nv68` (quay realism) | Scrapped at step 9: the quay goes |
| `stimming-rmap`, `stimming-7rqe`, `e6vi`, `w1xu`, `7vlf` (street-corner stage) | Scrapped at step 9; their material ideas live on in Surface materials and Wet surface |
| `stimming-cqs5` (every card on the stage) | Stays open; the card map above is its new content |

## Files and ownership

- Mine: `shaderbench/scenes/*`, the five new modules in `shared/`, their tests and card files.
- By agreement with the FX front session: `shaderbench/cards.js`, `filmbench.js`, `frame.js`, `panel.js`, and the importmap scopes in `shaderbench/index.html` that give `shared/edgecity/`, `shared/megacity/` and `shared/cars.js` three 0.186.1.
- `tools/build.mjs`: the new `.ts` files join its list.
- `albedo/`, `planetarium/`, `beer/`, `cauldron/`, `crossroads/` and `wires/` are read, not changed.
- Branch `claude/fxlab-scenes-e0f88d`, back into `feature/stimming-fyw3`. Commits through `tools/commit.sh --no-push`.

Opus does steps 1 and 2 and every shader. Plain card moves and docs in step 9 can go to a Sonnet session if Tom wants.

## Risks

- **Shared GL context** between three's WebGL2 backend and the raw cards. Step 1 tests it before anything rests on it.
- **The cloud march is heavy.** The pane's GPU has failed before. It starts at a third of the size with 28 steps, the toy's Standard. No speed test without a slot from Tom.
- **A bake fixes the sun.** In the Gallery the bake holds bounce light only; the direct sun stays live and its angle moves within limits.
- **Export weight.** A scene loads on first pick only. Target: under 100 KB of code, plus at most 1 MB of bakes. Albedo also reads the toy's street file (0.58 MB), with no second copy.

## Verification

For each scene:
1. `npm run build`, `npm run check`, `node --test tests/*.test.mjs`. New tests: every scene has the contract's fields, three views, named lights and a dispose; each WebGPU half matches its original's numbers on the CPU side.
2. In the pane, on a server for this worktree: `spike.html?scene=<id>` on WebGPU and with `?gl`, a clean console, all three views, Play, pause, reduced motion.
3. The two backends side by side: the halves meet with no visible seam.
4. Open and close the scene ten times: `renderer.info.memory` returns to its start.
5. Screenshots sent as files, then the running page opened for Tom. His yes closes the bean.

Done when Tom has said yes to each scene, on both backends, in the lab.

## Open: studio light and gobo

Two shared effects came up after the plan was approved. Tom said yes to filing them; he has not said who builds them.

| Bean | Where a scene needs it |
|---|---|
| `stimming-7jz6` Studio light: softbox, octabox, LED strip, seen in reflections | Still life, for its one soft light |
| `stimming-xf1h` Gobo: window, grid, caustic, cloud and rain patterns, beams in fog | Gallery, for leaf shadows and light shafts |

Until Tom decides, neither is part of this plan.
Method references only, credited, with no code or asset taken: Light Wrangler, Better Lighting V2.1, Procedural Studio Lights V1, Grungit V1.9.2, Sanctus Library Lite.
