# Flare stack (`flarestack/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None |
| Shelf | Main, number 91, alpha, toy version 1.5 (Tom, 2026-11-30) |
| Stage | Alpha |
| Series | Vistas |
| Accent | `oklch(0.8 0.16 60)` |
| Sound | No |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

An oil rig stands in the open sea, seen from near the water. A second rig stands far away for scale.
The hand operates the close rig. The scene runs on the daytime clock.
The build is at step 2 of `docs/plans/flarestack.md`: the sea, a plain sky, and a first pass of the rig geometry.
The sea is Buoy Business's FFT ocean, run live (Tom, 2026-11-29: "this is maybe where a cross over ought to happen").

## Rules

- One visual change per step. Tom judges each step live before the next one starts.
- Rigs are built in code. A downloaded model needs Tom's yes.
- No sound layer without Tom's ask.
- Flare stack is the reference toy for the shared fx and weather modules (Tom, 2026-12-06). A part is built here first, with its inputs as arguments. It moves into `shared/` after Tom's yes, on its own bean. Lines from other toys are copied; their files never change.

## Direction

Tom, 2026-11-29: one rig close, one far away; clouds and atmospheric light; a cataclysm, kind not decided.
The cataclysm comes after the MVP, as its own bean.

## Controls

<!-- gen:bar -->
Bar: v2.

| Slot | Holds |
|---|---|
| Top left (choice) | Hour: Now, Dawn, Day, Afternoon, Golden, Dusk, Blue, Night |
| Bottom left (actions) | Cut (key C): steps to the next camera cut |
| Bottom right (slider) | Weather: calm to storm. It sets the wind, precipitation, cloud cover, wave height, period, chop and whitecaps. |
| Weather in Dev (`?dev`) | Storm follows the Weather slider. Fog 0.4 equals 1 in Settings. Copy FX includes both. `FX_PRESETS.flarestack.weather` opens at Storm 0.35, Fog 0. |
| Key strip | None |
| Settings | Camera cut: ten cuts (V1 to V4 after Villeneuve, C1 to C4 after the Coens, K after Kojima, T after Tarkovsky), each wide, with the far rig small and distant behind the close rig; Far rig: 4.5 km, 7 km or 10 km; Fog: none to about 1 km of sight, not kept; Reset; Performance (Film trial): Look (Lively, the default, or Film: 30 fps, a light frame blend and shutter blur from the camera; stored as `stimming.flarestack.look`) and Quality |
| Dev (`?dev`) | Time: Hour (any hour, 0 to 24). Sky: Clear sky, Cloud light, Cloud speed. Weather: Wave height, Foam, Haze, then the precipitation rows (Falling, Drops, Drop light, Drop wind). Picture: Exposure. Camera: bearing, distance, height, look-at height, lens, pan, roll (a cut loads its values into these rows). Grain. FPS: 24, 30 or 75. Flame: the mode and the fluid rows. Blast: one button that blows the far rig up, and puts it back on the next press (Dev only: Tom, 2026-11-30); the event buttons under it (Tom, 2026-12-06): Rogue wave (Send one) and Lightning (Strike now: a bolt in any weather); Fire light (the fire's glow), Fire body (how much the fire hides what is behind it) and Wreck fire (the wreck fire's gain), not kept |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet |
| Drag | Nothing |
| Keys | Nothing |
| Wheel, pinch, tilt | Nothing |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | `three` |
| Importmap | Word for word |
<!-- /gen:stack -->

The camera looks at lit 3D rigs, and the shared GLSL bundles run in three.js 0.170 materials.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `stage`, `pageReady`, `whenVisible`, `onReducedChange`, `reduced`, `pixelRatio`, `onQuality` |
| `shared/intro.js` | `intro` |
| `shared/daytime.js` | `dayClock`, `HOURS`, `photocell` |
| `shared/water.js` | `WATER` (glint, noise) |
| `shared/sky.js` | `SKY` |
| `shared/precipfield.js` | `PRECIPFIELD`, `PF_KINDS` (the Falling kinds) |
| `shared/grade.js` | `GRADE` |
| `shared/lenslights.ts`, `shared/film-gl.ts` | The flares of the pilot flame and the blast: `lensLights()` names the lights, and Film's lens draws them in both looks (`glass: true`). The camera has the anamorphic lens with no aberrations (`FX_PRESETS.flarestack.lens`). The blast takes Blue scope with a strong streak and a frame wash that lifts the whole picture: a long blue line and tall ghosts (Tom, 2026-12-23: "a big anamorphic one akin to rail gun and the fireworks toy"). The pilot takes Subtle scope at size 0.25 with no streak. It is stronger in the dark (Tom, 2026-12-06). The blast's flare and wash are the flash only, gone by 5 s (Tom, 2026-12-06: the fire has no flare). Both stand in `FX_PRESETS.flarestack.flares`. Dev groups Flare: Pilot flame and Flare: Blast (stimming-5fpn) |
| `shared/volnoise.js` | `volTex` (built from `volnoise.ts`) |
| `shared/air.js` | `AIR`, `R_EARTH`, `sunLight` (`spikewater.ts` only) |
<!-- /gen:shared -->

Local copies of shared code: none.

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `index.html` | The page |
| `src/main.ts` | Boot |
| `src/setup.ts` | Stage, canvas, renderer, intro, storage |
| `src/state.ts` | Frame loop state |
| `src/loop.ts` | Frame loop and sleep |
| `src/view.ts` | Camera and canvas size |
| `shared/oilfire.ts` | The oil fire and the smoke plume moved here word for word (stimming-oilf); Flare stack is the reference. `OIL_BODY` and `OIL_FIRE`: flame tongues that climb and lean down the wind, a march of 20 steps, the oil fire palette. `PLUME`: a black plume that climbs, bends down the wind and levels out under a cap; a calm lets it climb steeply, a gale drags it low (Tom, 2026-12-06: long black smoke dragging, responsive to weather); its own march of 32 steps in a box along the wind |
| `src/scene/blast.ts` | The far rig's explosion: a marched smoke volume on the shared volume noise (recipe after Railgun's blast), a fire that rides up inside the rising cap and cools over a minute (the stem stays dark smoke: Tom, 2026-12-06), smoky and fiery billows that roll in the cap on a Hill's vortex flow, two Worley noise phases that fade in turn (Tom, 2026-12-06: billows that roll up with Worley, not a blinding flare), then the oil fire at the wreck for minutes (`fx/oilfire.ts`) and its long black plume (`fx/plume.ts`), a flash; it also gives the blast's light and the rig's sink |
| `src/tune.ts` | `TUNE`: the Dev gains on sky, sea and haze |
| `src/post/grain.ts` | Film grain: a sheet that multiplies the finished frame, drawn last |
| `src/scene/sky.ts` | The sky dome: the hour's palette and a cloud volume, a slab from 900 m to 2,600 m marched in 40 steps at two thirds size in its own target; the shape comes from the baked Perlin-Worley volume with fine Worley erosion; three light steps toward the key and one upward for light that leaks through thin cloud; the flares light it from below; `skyColor()` gives the sea's mirror a flat sheet with the same cover |
| `src/scene/lightning.ts` | Far lightning above Weather 0.5: strikes 6 to 14 km out in front of the camera, most inside the cloud, some as a bolt to the sea; two strokes at most, 0.4 s apart; none with reduced motion. `sendStrike()` (the Dev button) sends a bolt now, in any weather |
| `src/scene/world.ts` | Scene, lights, clock |
| `src/sea/sea.ts` | The sea on the shared bundle `shared/waterscape.ts` (Tom, 2026-12-13: "the full new ocean"): fine shading, the foam fluid round the near rig's legs, the foam field beyond it, and the splash (crest spray, gale spindrift, slams on the legs). This file keeps the weather and fog mapping, the rogue wave, `seaHeight()` (rollers and rogue, no clock) and `rogueStrike()` (how hard the rogue's face hits a point) |
| `src/sea/impact.ts` | The rogue's impact (Tom, 2026-12-06): spray explodes up the outside of the cellar deck's two sea edges, green water runs over the deck, and white water climbs each leg until the water reaches the deck. Up to 6000 particles, in sea time; the cellar deck is a slab the spray stops under and runs across |
| `shared/spray.ts` | Spray, a free module (moved from `src/fx/`): a port of Ship launch's `spray.js` (that file stays as it is; kinds after Ponlai's Spray.ts, MIT). Drops draw as streaks; dense spray flies as a mass of water, then breaks into torn clouds that ride the wind. Lit by the key, white water's colour, the haze and one lamp |
| `src/sea/spectrum.ts` | The sea state, from `shared/ocean-recipe.ts`: JONSWAP wave systems over three cascades |
| `src/sea/fft.ts` | The live inverse FFT on the GPU for the spike-water view; the engine is `shared/ocean.ts` |
| `shared/foamfluid.ts` | The foam fluid (moved from `src/sea/`): a flat 2D fluid (768 cells, 512 m round the close rig) that carries roller foam and a streak dye; the method follows Salmon run's fine fluid (`salmonrun/src/sim/fine.ts`): carry, force, vorticity confinement, 16 pressure sweeps, a MacCormack dye step. The near rig's four legs stand in it: the waves sway them in the foam's frame, the flow parts round them, and white water breaks on their leading faces and when a crest climbs them (Tom, 2026-12-06: foam breakage at the pillars). The surface drifts slowly down the wind |
| `src/scene/rig.ts` | One rig: `buildRig({ far })` returns `{ group, parts }`; `LEG` and `DECK` give the legs and the three decks |
| `src/scene/env.ts` | The sky as an environment map (Tom, 2026-12-06: PBR the rig): a gradient dome on the day's palette, cloud cover and sea, prefiltered by `PMREMGenerator`. `applyDay` bakes it again when the light changes, four times a second at most; the hemisphere fill drops to 0.5 |
| `src/scene/wear.ts` | Weathering patched into the rig's steel and paint: rust streaks that run down, grime, a dark splash zone below 15 m with weed at the waterline, and wet, glossy steel in heavy weather (`wearU.uWet`) |
| `src/scene/struts.ts` | Instanced tubes and boxes, a colour per instance; a seeded generator |
| `src/scene/lattice.ts` | A lattice box boom and a square lattice tower |
| `src/scene/flame.ts` | The flare flame and its soot: a gas sim and its ray march; exports `flames` |
| `src/scene/flamesheet.ts` | The flame as a noise quad: the Dev sheet's second flame mode |
| `src/scene/precip.ts` | Precipitation: streaks in a box of air ahead of the camera; `precipDev()` rows |
| `shared/weather.js` | `offshoreWind(storm, calm)` gives the mean speed in m/s after fog. `windAt(mean)` gives the velocity downwind in world XZ. With `{ t, gain }` it adds gusts and veer at simulation time `t` in seconds. `codeRed` drives both the wind and the sea. |
| `src/sea/conditions.ts` | The weather state (`shared/conditions.ts`, `stimming-vqjw`): one storm, fog, wind and clock for the sea, the rain, the flames, the smoke and the clouds. `wx` in `sea.ts` holds it. The clouds go down the wind at 1.35 times its speed, about 13 m/s in the opening breeze; the flat sheet in the sea's mirror goes with them |
| `src/scene/wind.ts` | `gust()`: the flame's and the drops' velocity, from the state. One clock, so a gust tips the rain and the flames together. Blast smoke and rogue impact spray take the mean. |
| `src/scene/lamps.ts` | Lamp halos; the random floodlights and the blinking top lights |
| `src/scene/tarp.ts` | The scaffold tarp: a Verlet sheet, ported from `tarpwrap/sim.js`, and its mesh |
| `src/ui/bar.ts` | Bar spec |
<!-- /gen:files -->

## Rig

A fixed jacket platform, in metres. The sea surface is y = 0. +x is the flare side; the camera looks at the +z face.
The geometry is a first pass (plan step 4, and the geometry of step 5). Tom has not judged it.

| Part | Build |
|---|---|
| Legs | Four plain round pillars, 7.2 m across, straight, from -24 m to the cellar deck; one ring of tubes at 13 m (Tom, 2026-11-30: less wide, pillars as in the block-out) |
| Waterline | Conductor pipes, two risers, three caissons, a boat landing with stairs |
| Decks | Three decks of 70 by 60 m at 20, 28 and 36 m: girders, joists, columns, bay braces, handrails |
| Modules | Seeded boxes on the two lower decks; tanks, pipe runs, a pipe bridge, containers, two stair towers |
| Quarters | Five white storeys, roof plant, a mast, four lifeboats on davits |
| Helideck | An octagon 22 m across on a truss, with a net frame |
| Derrick | A drill floor at 42 m; a lattice tower 56 m tall, 12 m to 3 m square; a crown block |
| Flare boom | A lattice boom of 72 m, raked 36 degrees, with a pipe and a burner |
| Cranes | Two pedestal cranes with lattice booms: one high, one low |
| Scaffold and tarp | A scaffold of 7 bays by 8 lifts stands on the top deck, against the quarters' +z wall; a grey-white sheet of 16.8 by 14 m with a loose hem; the bottom lift is open (Tom, 2026-11-30: on the side of the house, not hanging off the rig) |

- `parts`: `derrick` (a group), `flareTip` (a point at the burner), `cranes` (two groups that turn about y), `helideck` (a mesh), `tarp` (a mesh; `userData.sim` holds `wind`, `level` and `gusts`), `floodlights` (named points; each carries a lamp head).
- Two materials, white; each instance carries its colour. `steel` is smooth; `paint` is matt. The helideck has its own.
- Counts at the first pass, before the pillars, the tarp and the lamps: close rig 2,990 instances and 11 draw calls, far rig 804 instances. Not counted again since. Far rig (`far: true`): struts are 1.6 times thicker, 0.55 m at least; no fine braces, no handrails.
- The tarp steps its sheet in `onBeforeRender`, at 120 Hz, 4 steps a frame at most. It rests when no frame draws and under reduced motion. Both rigs show the one sheet. `level` is 0.6; the Weather slider does not drive it yet.
- Lamps (Tom, 2026-11-30: fewer, dimmer, sodium; lamps through the tarp; floodlights not always on; top lights blink; better lamp quality): each lamp (`src/scene/lamps.ts`) is a hard point with a lens streak across, a short one up and a thin glow, additive. A far lamp is a point of about one pixel; sea haze dims it, and it has no streak or glow (Tom, 2026-11-30: the distant lights, flares and globes redone). Sodium orange floodlights hold on or off for 25 to 70 s, seven in ten on; they warm up over 4 s. Red top lights flash together each 2.6 s. Reduced motion holds every lamp steady. Four work lamps glow through the tarp, in the sheet's material. A few cabin windows are lit; three point lights stand on the close rig. `lampLevel(k)` sets them all; `applyDay` calls it, so the lamps are off by day and come on through dusk.
- Flame (Tom, 2026-11-30: fire fluid from the arms, and in the distance; then: port the fluid): a gas sim at the burner, ported from `cloudbottle/fluid.js` (K3): a grid of 48 by 64 by 48 cells of 0.55 m in one atlas of 384 by 384, half float; curl, advect, 16 Jacobi steps, project, dye (soot and heat); the box is open. One step a frame, in the close flame's `onBeforeRender`; 21 small passes. A ray march of 80 steps draws it on a box of 26.4 by 35.2 by 26.4 m. Gas under the burn point gives no light, two sizes of noise bite the edge, and the march jitter holds still in time (Tom, 2026-11-30: fewer ghosts, more crispness and temperament). The burner surges now and then, and the wind gusts and veers. Both rigs show the one gas. The soot uses a plain shade, not Fire's light march. The close flame carries one point light for the steel. `flames` holds each flame's world place, live `level` (about 0.6 to 1.5) and colour, for the sky and the sea. It burns at every hour; reduced motion holds it still. Dev (Tom, 2026-11-30: a toggle between the flame modes, and the fluid's controls): `FLAME` holds every live setting; `flameDev(wake)` returns the Dev rows (Flame: Gas sim or Noise sheet; then buoyancy, soot weight, turbulence and its size, vorticity, damping, wind, wind drag, jet speed, emit heat, cooling, soot yield, soot loss, intensity, soot density). `ui/bar.ts` must spread them into `dev`.
- Precipitation (Tom, 2026-11-30: precipitation settings, the modules from Tarp wrap): `shared/precipfield.js` streaks, as Tarp wrap draws them: rain, drizzle, downpour, sleet, snow, hail or none. A box of 40 by 26 by 40 m stands 15 m ahead of the camera; it wraps. The sky light and the close flare light the drops. Weather brings drizzle at 0.45, rain at 0.6 and a downpour at 0.85. Below 0.45 the air is dry. A Dev pick holds until Storm changes. Fog keeps the pick. `?precip=<kind>` opens one for QA. `PRECIP` holds the live settings; `precipDev(wake)` returns the Dev rows (Falling, Drops, Drop light, Drop wind). The close rig's group carries the one mesh.
- Wind (Tom, 2026-11-30: the flames follow the rules of the precipitation, wind and so on; in extreme weather the flames go off; Tom, 2026-12-06: the pilot flame never goes out, even in extreme weather): `gust()` gives one gusting wind, 4 to 20 m/s from the Weather slider and up to 38 m/s in code red, towards +x and +z; the gas flame, the sheet flame and the drops all take it. A storm also tears the gas harder. The flare never blows out. The Flame Dev rows gain Weather wind; Wind along and across are now an added wind, 0 by default.
- No textures or shadows yet. `disposeRigs()` frees the shared shapes and materials; no caller yet.

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Waves, 3 cascades | 128 x 128 float target each | `WAVES_FS` | The wave amplitudes at this time |
| FFT, 14 stages per cascade | Two 128 x 128 float targets, in turn | `STAGE_FS` | Turns amplitudes into shift and height |
| Foam memory | Two 512 x 512 float targets, in turn | `FOAM_FS` | A fold lays foam; the foam fades over 2 to 6 s |
| Scene | Screen | `MeshStandardMaterial` with the sky as its environment map (`scene/env.ts`) and weathering (`scene/wear.ts`); the sea's `ShaderMaterial`; ACES tone map | Rigs, sea, fog |

### Uniforms

The sea (`src/scene/sea.ts`):

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uC0`, `uC1`, `uC2` | sampler2D | The cascades: R and G shift, B height | 1320 m, 220 m, 44 m tiles |
| `uChopK` | float | Sideways shift gain | 0.9 to 1.6 |
| `uHs` | float | Significant wave height in metres | From the weather |
| `uHero` | float | Height of the hero rollers in metres: four long-crested waves, 95 to 260 m long, in one direction, with wave groups | 0 to 6.3 |
| `uRed` | float | Code red, the top quarter of the Weather slider (Tom, 2026-12-06: "extremely brutal and hostile at max weather"): rollers 40% taller with short crests, nearly every crest breaks and its white water tumbles down the front face, spume streaks marble the sea, a low veil of driving spray races down the wind, and the wind blows a hurricane | 0 to 1 |
| `uRogue` | vec4 | The rogue wave (Tom, 2026-12-06): one focused crest, 320 m long and 22 to 30 m high, that runs down the wind through the near rig and buries the cellar deck; a deep trough runs ahead of it; it breaks white near its peak and leaves foam behind; the legs and the camera take it. Code red sends one 15 to 30 s of sea time after it starts, then one every one to two minutes; the loop stays awake while one is in flight. x: crest distance past the rig; y: height; z: wavenumber; w: how hard it breaks | |
| `uFft` | float | Gain of the FFT ocean; it drops to surface detail in heavy weather | 1 to 0.5 |
| `uKey`, `uKeyDir` | vec3 | The sun or moon in the mirror | `KEY_GAIN` 6 |
| `uDeep` | vec3 | The water body colour | From the hour |
| `uFoam`, `uFoamCol` | float, vec3 | Gain of the small whitecaps where the FFT surface folds; the foam colour | 0.8 to 0.4 |
| `uBreak` | float | How much the hero rollers break: a soft cap on the tallest crests of a group, a smeared trail behind, and a milky green veil of aerated water | 0 to 1 |

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `pixelRatio` |
| Slow-frame step | None |
| Idle | The loop stops 60 s after the last input (`?sleep=<ms>` for QA) |
| Reduced motion | No camera drift; the sea stands still |
| Start-up | Shell default |
| Measured | Not measured |

## State and storage

| Key | Holds |
|---|---|
| `stimming.flarestack.hour` | The Hour choice |
| `stimming.flarestack.cut` | The camera cut |
| `stimming.flarestack.grain`, `.fps` | Dev: the grain strength and the frame rate |
| `stimming.flarestack.far` | The far rig's distance: `near`, `mid` or `far` |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.170.0 | Library | MIT | `CREDITS.md` |
| Buoy Business (Tom's Havoc project, `lab/ocean/oceanbake.mjs`, `ocean.js`) | Technique: the JONSWAP sea states, the cascades, the fold foam | Tom's own | None needed |

## Tests and QA

`npm run check`. Looks get Tom's eye in the in-app pane.

## Known issues

- Tom, 2026-11-29: the sea needs the look, not advanced physics. The reference is a heavy, dark sea; the surface look is redone: a broad normal for a soft mirror, slick and ruffled patches, a wide sheen and a green crest glow. The foam is redone too: roller crests break in pieces, with smeared trails and a milky veil. The sky waits for its own pass.
- The device must draw to float or half-float targets.
- Haze (Tom, 2026-12-06: realistic horizon haze and blur): the sea fades out along the eye ray, `1 - exp(-dist / (0.62 * fog far))`, so the far sea melts into the horizon colour. Grazing rays past 1.5 km blur the line where sea meets sky. The sea's haze takes the same flame and blast glow as the sky above it, so no seam shows.
- Fog (Tom, 2026-12-06: 'Yes, Flare stack'): the Settings Fog slider runs the shared `weather(k, { fog })` to fog 0.4, about 1 km of sight. The fog layer (`fogD`, `fogH`) greys the horizon colour, fogs the sky dome and its clouds (`skyFog`), the sea (`skHaze`), the rigs (the scene fog pulls in to the visibility), the flames and the lamps (`fogT`). The sun dims by `sunK`. Fog stills the air: the wind, the swell, the chop and the breakers drop by the shared module's ratios. Fog 0 gives exactly the old values.
- The cloud cover follows the Weather slider (0.55 to 1); the sky is never clear. Each flare lights the cloud base (900 m) and the wet air round it; the sea mirrors both. The blast and the wreck fire light the cloud base at about a tenth of the fire's own brightness (Tom, 2026-12-06: realism; it read very bright). They also light the haze: a wide warm glow round the blast that fills the sky, thickest low down; the flash washes the whole frame, but not with reduced motion.
- The toy has a main-shelf tile and a menu icon (icon round 4, A). Its favicon is not made yet, so the page logs one 404; `tools/favicons.mjs` makes it and launches a browser.
- The shell's phone block is off for now (Tom, 2026-11-30), so phones play the toy.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-dx20` |
| Plans | `docs/plans/flarestack.md` |
