# Albedo (`albedo/`)

Named by Claude, kept by Tom, 2026-11-30 ("Keep Albedo"). Bean `stimming-rdgr`.

| | |
|---|---|
| Dutch | Albedo /ɑlˈbeːdoː/ |
| Motto | None |
| Shelf | Main, number 109, alpha, toy version 1.5 (Tom, 2026-12-07); on Slate |
| Stage | Alpha (Tom, 2026-12-07) |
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

- The city is Edge City (`shared/edgecity/`, Tom, 2026-12-06: "Edge City first"): white slabs and monoliths, low on the shore, rising to a core 6.5 km out and a lower one to the right. Four megastructures stand clear of the cores, inside the frame: an arch, a sky slab, a wall and a lattice. The lattice replaced a stepped arcology (Tom, 2026-12-06: "ziggurath is cheap -- take off -- hollow or structure with perforations is cooler"): a hollow white tower, its walls punched through, turned to face the camera so the sky shows through. Tom, 2026-12-06: "way too dense and not very tall", then "a bit more sparse", then "a bit more empty space between buildings": the lots are wider with 16 to 37 m between them, 45 percent stay open, and the core peaks at about 1.3 km. The Dev toggle Edge City off shows the Megacity (mid to giant districts, seed 90210) to compare.
- Colour accents (Tom, 2026-12-06: "colour accents on buildigns a la mirrors edge"): two building tones in eleven paint their white parts a strong flat red, orange, blue or yellow, and tint their glass the same colour, with a grey glint at a low angle. About one building in six. An accent takes only half the sky's blue, so a yellow does not go olive. The Megacity takes none. Tom, then: "Stronger".
- The streets are central Singapore's, from OpenStreetMap (Tom, 2026-12-06: "can we get a street plan from singapore pls just a web of things -- this grid doesnt work"). Buildings line the streets and turn to face them. The first web spread 12 km of map over the island and read too dense, with needle towers; Tom, 2026-12-06: "zoom in and just take a crop of singapore". The map now shows a 5.6 km crop at zoom 2, and no tower stands more than seven times as tall as it is deep. About 1,900 buildings, 67,000 triangles, built in about 50 ms.
- An island city state across the water, after Singapore's bay (Tom, 2026-12-06: "use an island city state layout so we can have water that the city is on the other side of"). Both cities take the island's `land(u, v)` test. Its coast is about 2.3 km out; its west end stands left in the frame, with open water past it.
- Quay opens on a terrace 60 m above the bay (Tom, 2026-12-20, `stimming-hpb8`). The eye stands 1.62 m above the paving. The camera looks over the rail toward the white city, with a globe lamp to the left and a red pipe to the right. Skyline keeps the original unobstructed view. Pick Quay or Skyline on the bar, press 1 or 2, or press V to switch. Home returns to Quay. Both views share the clock, weather and fog.
- The water is the shared ocean, `shared/waterscape.ts` with fine shading (Tom, 2026-12-13: "flare stack and albedo will receive the full new ocean now"; `stimming-ahjq`): the FFT sea, the rollers, foam lace, the foam field, and Spindrift and splashes from breaking crests. Albedo puts its own GLSL in through the bundle's `host` option: the city mirror (a `Reflector` render, read along the bent ray and blurred on ruffled water), the shore cut (`SHORE`), the lab's air by channel and the fog layer; the sea ends with the renderer's ACES curve. The sea stands at the quay level, 1.5 m down. The calm opening shows no breaking crests, so no foam; a storm shows the foam and the spray. The rain rings on the water and the cloud shadow on the glint are gone for now.
- The look is Albedo's own day material in place of the Megacity's night shader.
- The Shader bench's Albedo scene comes to the toy whole (Tom, 2026-12-20: "All of the improvements that we've brought into the albedo scene on the card lab need to make their way to the toy as well"; `stimming-bsdj`). Every Albedo shader is linear light and ends with the renderer's ACES curve; the levels are the lab's (exposure 0.64, haze 36 km).
  - The sky is `shared/atmosphere-gl.ts`: every bounce, haze and smoke, baked to a small map when the light changes. Smoke reddens a low sun.
  - The clouds are `shared/clouddeck.ts`, the WebGL2 twin of `clouddeck-tsl.ts`: each sample takes the sun at its own height, a high sheet lit from below after sunset, soft edges and wisps, and the cloud in the mirror and the fill light.
  - The moon shows its phase and a halo. The city's glass mirrors the cloudy sky; the haze takes blue first.
  - The terrace is the lab's, on `shared/surfaces-gl.ts`: painted concrete, pavers, painted metal, satin steel, the cast block's formwork, a slot drain and the lamp's conduit.
  - Settings adds Smoke and dust, High cloud, June sun (Vancouver on 21 June; its sunset shows in the frame) and Airplane (Off, Distant, Overhead). The airplane is `shared/airframe.ts`, painted in GLSL.
  - On High quality the towers' shadows darken the lit haze (`albedo/src/shafts.ts`).
- The toy and the lab use `shared/bay-light.ts` and `FX_PRESETS.albedo` (`stimming-abjh`). The Weather card opens on Albedo. Road is its other scene. To match Settings, use Storm = Weather and Fog = 0.4 × Fog, or use the Dev values directly. The card has the same sky, cloud shadows and fog over a calm bay. The toy adds the moving ocean, city reflection and rain.
- The bar's Weather slider runs `weather(k, { fog })` from `shared/weather.js`. 0 is calm, 1 a storm. The opening at 0.13 is dry: 0.254 cloud cover, 36 km haze distance and sea state 0.078. At full storm, sea state reaches 0.6 without fog. The sea lies flat under the land. The cloud march runs at half size with 34 steps on High, a third with 24 on Standard. The deck starts at 40 s on the sea clock. The mirror and terrace read the small sky map. Cloud shadows drift over the city. Plan: `docs/plans/clouddeck.md`.
- The sea moves at 30 frames a second. A minute after the last tap or key, the motion eases out over 2 s and the loop stops; a tap wakes it. Reduced motion keeps the sea still. A hidden page draws nothing. Each draw steps the sea (the FFT, the foam field, the spray) and renders the scene twice: once for the reflection, with the sea hidden. Quay then draws the foreground with a separate depth range. Rain uses that depth to hide drops behind the terrace.
- The sky is `shared/atmosphere.js`, lit through `atmosphereFor()` from the staged clock of `shared/daytime.js` (Tom, 2026-12-06: "there is no true 24hr tod like we had in buoy business"; plan step A1, `stimming-uo2p`). The sun is up from 6 to 18; a full moon stands high every night (`moon: 'high'`). Quay opens at 17:10 with the lab scene's sun 41 degrees left of the camera. Both views share that sun (Tom, 2026-12-20: "Key and Skyline have different lighting or time of day setups almost"); Skyline's own 208.62 degree turn is gone.
- Settings holds a Time of day slider over the staged day, 00:00 to 24:00 (Tom, 2026-12-06: "TOD sldier", then the Settings slider). It moves the sun, the moon, the sky, the haze, the cloud light and the cloud shadows together.
- Settings holds a Fog slider under Time of day (Tom, 2026-12-06: "Keep it in Settings"; the bar holds one main slider, Weather). It runs `weather(k, { fog })` to fog 0.4, about 1 km of sight, as the skyline stands kilometres off. The fog layer lies low: the city, the water and the sky fade into it, a tall tower stands out of it, and the cloud deck fades as the sky does. Fog stills the sea and dims the sun. The page opens with no fog.
- City lights and night, after Tarp wrap (Tom, 2026-12-06: "city lights -- take cues fro what we did in tarp wrap"; picked warm). Past civil dusk the exposure holds, so the lamps keep their strength; they fade against the day sky. The night sky is Buoy Business's: `skNight()` and the star field from `shared/sky.js`, through ACES and the display curve (plan step A2). No lift remains: the sky's navy fills the walls, the clouds and the haze. At night a share of rooms glows, seven warm in eight; far rooms stay points of light. The glass dims, sodium pools lie on the streets, lamps show, the lower walls take a warm glow, and the haze takes the town's glow. The lattice tower has no glass, so it carries its own lamps (Tom, 2026-12-23: "we need a distant light on the big tower (also big tower needs some ngiht lights)"): lit rooms, red aircraft lamps at the crown and half way up, and a steady lantern on top. In the Shader bench scene the lantern is a named light at a twentieth of the terrace lamp's strength, so the Lens card draws a small flare on it.
- Rain starts above Weather 0.13. `pfRain()` blends drizzle, rain and downpour from `PF_KINDS`. The drops fall at 3.2 to 9.6 m/s. They take 60% of the wind in drizzle and rain, rising to 80% in a downpour. Dev's World precipitation group sets the radius, spread, phase, fall speed and exposure. Storm restores the curve. Fog keeps the edits.
- One state holds the wind and the clock for the rain, the clouds and the sea: `bayConditions()` in `shared/bay-light.ts`, on `shared/conditions.ts` (`stimming-vqjw`; guide: `docs/guides/weather.md`). All go the way the sea rolls, `SEA_WIND`. The clouds move at 12.7 m/s in calm air and faster in a storm. Gusts change the rain's speed and direction. Neither the camera nor the hour turns the wind. `pfMotion()` adds each step's travel to the previous drift. The same velocity sets the streak angle.
- Drops wrap in a box of air 15 m ahead of the camera, as in Flare Stack. The sky and haze light them. Sun or moon adds light except under a cloud's shadow. A separate pass keeps drops out of the mirror and inside the near plane. Rain softens the reflection on the sea.
- Dev rows under `?dev`: Light (exposure, haze distance in km, shadow in haze), Weather (storm, fog), Daytime (hour), Cloud deck (cover, base, top, density, pattern, high cloud and its height), Camera (height, turn, tilt, lens; Top down, a plan view from 20 km up), Lock in (Copy view JSON), Water (the sea's clock in seconds, forward only; mirror reach), City (Edge City or Megacity; map zoom and position). A storm change replaces manual cloud cover. A fog change keeps it.
- The menu icon is round 3's A (`icons/spike-albedo-3.html`; Tom, 2026-12-06: "A shaded object albedo 3"): white towers seen from the roofs, their walls running up to one point, sky-blue glass, a red pipe. The pointer sweeps the view and a glare runs over the white. Module `shared/menu/icons/albedo.js`; the intro logo is `shared/emblems/albedo.svg`; the favicon `shared/favicons/albedo.png` is its tile.

| File | What |
|---|---|
| `albedo/src/main.ts` | Boot, the bar and Dev rows, draw on demand |
| `albedo/src/setup.ts` | Stage, canvas, renderer, intro, the shared uniforms `U` |
| `shared/bay-light.ts` | `bayWeather()` maps the storm and fog to the air, deck, rain and sheltered sea. `makeBayLight()` supplies both renderers with the staged or June sun, moon, exposure, lamps, sky bake, fog light and cloud shadow box |
| `albedo/src/sky.ts` | The sky bake (`bake`) and the cloud deck (`deck`); `LIGHT_GLSL` gives every shader `skyAt`, `cloudy`, `clearAt`, `hazeAt` and `fillAt`. `setAir()` supplies the weather. `light()` requests a change. `lightNow()` applies it before the next frame |
| `albedo/src/city.ts` | `makeCity(edge, streets)`: Edge City on the street web, or the Megacity on the island, its meshes moved to the white day material (ribbon or full glazing), the two land slabs. The land is one-sided, so the mirror never shows its underside |
| `albedo/src/island.ts` | `onIsland(u, v)`: an ellipse with capes and bays; `landGeometry()`: the island and our quay as flat land with a sea wall; `MAP` and `streetsOnIsland()`: the crop of the street map, placed on the island; `SHORE`: the same land test in GLSL, for the sea |
| `albedo/data/singapore.json` | Central Singapore's streets, 12.2 by 8.2 km: width and points in metres, x east and y north from the box's centre. © OpenStreetMap contributors, ODbL |
| `albedo/tools/singapore.mjs` | Bakes the street file from Overpass: `node albedo/tools/singapore.mjs` from the repo root |
| `albedo/src/water.ts` | The water: `createWaterscape` with Albedo's host GLSL (mirror, shore, fog); a `Reflector` off the scene for the city mirror, drawn by `mirrorPass()`; `stepSea()` runs the sea on Albedo's clock; `rainSea()` softens the mirror in rain |
| `albedo/src/rain.ts` | `drawRain()` takes the simulation step, world wind and drop properties. It draws the `precipfield.js` drops after the scene. |
| `albedo/src/view.ts` | Quay and Skyline camera settings, Dev plan view and the far camera with its 20 m near plane |
| `albedo/src/quay.ts` | Draws the near layer over the bay. A small map of the cloudy sky, drawn on the GPU and partly greyed, lights the terrace and shows in its steel; it is made again when the light changes and until the clouds stand still. The terrace and the city each have a shadow map. The terrace's map lies along the rail, so a low sun draws straight edges. The mirror uses the city's map. |
| `albedo/src/terrace.ts` | The lab's terrace: paving, parapet, rail, slot drain, conduit, lamp, cast block and red pipe. `shared/surfaces-gl.ts` gives each surface its colour, roughness and normal; the shader adds the contact shade at each wall's foot and the cloud deck's shadow |
| `albedo/src/plane.ts` | The airplane: `shared/airframe.ts`'s geometry and trips, painted in the city's light, with its lights |
| `albedo/src/shafts.ts` | High only: the far scene draws to a linear target, a half-size pass adds up the towers' shadows along each ray, and the composite applies the film curve |

## Earlier skies

Run `node tools/scenewas.mjs albedo` after the site build. The local archive uses the Git revisions listed in that script. The toy pages use the current shell and the original rendering code. The archive stays in `shaderbench/scenes/was/` and does not ship.

- In `albedo/?dev`, open **Dev → Versions**. The eight toy skies run from the first volume through the move to the lab sky. The list at top left switches between them. **Now** returns to Dev.
- In `shaderbench/?m=clouds`, choose **Cloud deck → Version**. Other cards that show Albedo have the same list. Scene picks open the scene page with the controls of that revision. Press **V** to step through the scenes at the same hour and camera angle.
- **First clouds** starts at 30% cover, pattern 1 and cloud time 0. Play runs at 6×. Try **Gold** for pattern 3 at sunset. **Shared weather** opens at 25.4% cover, 40 seconds and 1×. It keeps the previous city lighting. **Now** turns each wall normal toward the eye and reduces sky fill, street bounce and glass reflections on the lab skyline.

## Open

- Tom's verdict on Edge City: heights, spacing, the kinds.
- Later (Tom, 2026-12-06): airships or carriers in the sky; atmospheric haze, distance, time of day.
- Strict type check: `shared/megacity/*.js` fails strict mode, so the toy has no `tsconfig.json` yet. The fix is type shims in `shared/megacity/`, which needs its own bean and Tom's yes.
- A finished-building kind, coral accents, the small animations.
