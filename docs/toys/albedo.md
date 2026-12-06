# Albedo (`albedo/`)

Named by Claude, kept by Tom, 2026-11-30 ("Keep Albedo"). Bean `stimming-rdgr`.

| | |
|---|---|
| Dutch | Albedo /ɑlˈbeːdoː/ |
| Motto | None |
| Shelf | Lab |
| Stage | None |
| Series | None |
| Accent | `oklch(0.92 0.04 230)` |
| Sound | No |
| Signed off | No |

## Idea

Tom, 2026-11-30: a city of white, a sweeping and dense megacity skyline.
It is close to the far-city work in Leaky condo (`tarpwrap/`).
Little interactivity: a couple of small animations. It is likely the last XXXXL toy.

## Now

A first look, a spike (Tom, 2026-12-06: plan approved). Scene type: three.js 0.170, TypeScript.

- The city is the shared Megacity (`shared/megacity/`): the mid to giant districts, no air props, seed 90210.
- An island city state across the water, after Singapore's bay (Tom, 2026-12-06: "use an island city state layout so we can have water that the city is on the other side of"). The Megacity's `land(u, v)` test keeps blocks, streets and traffic on the island. Its coast is about 2.3 km out; its west end stands left in the frame, with open water past it.
- The camera stands 60 m up on a bare quay on our shore.
- The water is Flare Stack's FFT sea (Tom, 2026-12-06: "lets try and bring stack flare water in here"): a calm sea state, held still at one moment. Broad and fine normals, slick and ruffled patches, a sun glint, Fresnel. Its mirror is the city: a `Reflector` render, read along the bent ray and blurred on ruffled water. The FFT runs once per sea state, not per frame.
- The look is Albedo's own day material in place of the Megacity's night shader.
- A still frame. It draws on load, resize, a quality change or a Dev row; no frame loop. Each draw renders the scene twice: once for the reflection.
- The sky is `shared/atmosphere.js` at 17:00 on 21 June in Brussels. The sun stands behind the camera, to the left.
- Dev rows under `?dev`: Light (hour, exposure, seeing, white haze, bounce fill), Camera (height, turn, tilt, lens), Lock in (Copy view JSON), Water (sea state, moment, mirror reach), City (Giants).

| File | What |
|---|---|
| `albedo/src/main.ts` | Boot, the bar and Dev rows, draw on demand |
| `albedo/src/setup.ts` | Stage, canvas, renderer, intro, the shared uniforms `U` |
| `albedo/src/sky.ts` | The day sky in two passes (one scatter, second bounce); `light()` sets sun, sky fill, bounce, glass and haze from `atmosphereAt` |
| `albedo/src/city.ts` | `makeCity(giants)`: the Megacity on the island, its meshes moved to the white day material, the two land slabs |
| `albedo/src/island.ts` | `onIsland(u, v)`: an ellipse with capes and bays; `landGeometry()`: the island and our quay as flat land with a sea wall |
| `albedo/src/water.ts` | The water: a ring mesh round the camera, shaped by the FFT; a `Reflector` for the city mirror; `runSea()` runs the FFT when the sea state changes |
| `albedo/src/sea/spectrum.ts`, `sea/fft.ts` | Copies of Flare Stack's sea state and GPU FFT (`flarestack/src/sea/`); keep the copies the same. A move to `shared/` needs its own bean |
| `albedo/src/view.ts` | The roof camera on our quay; `CAM` holds height, turn, tilt, lens |

## Open

- Tom's verdict on the spike: do the construction-site models read as Albedo in white? Giants on or off?
- Strict type check: `shared/megacity/*.js` fails strict mode, so the toy has no `tsconfig.json` yet. The fix is type shims in `shared/megacity/`, which needs its own bean and Tom's yes.
- A finished-building kind, coral accents, the small animations.
- A live menu icon (icons react to the pointer).
- A favicon: `shared/favicons/albedo.png` is missing, so the page logs one 404.
