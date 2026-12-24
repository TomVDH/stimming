# Window seat (`window/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Vensterplaats /ˈvɛnstərˌplaːts/ |
| Motto | The best part of the flight is looking out. |
| Shelf | Main, number 33 |
| Stage | None |
| Series | Vistas (`vistas`, Vergezichten) |
| Accent | `oklch(0.86 0.13 70)` |
| Sound | Yes |
| Legacy build | No (removed 2026-11-30) |
| Signed off | Yes (`data-done`) |
<!-- /gen:identity -->

## Idea

A window seat on an airliner at cruise height, over a baked map of the Lower Mainland. Drag to lean and peer out, step the time of day, raise the storm, and dim the glass.

## Rules

- The Vancouver world is the default flight. It flies over a baked map of the Lower Mainland.
- `?van=0` flies the invented country. `?ode` wins over both.
- `window/src/van.ts` holds the track, the start, the airports and the map loader.
- `window/van-coast.png` and `window/van-land.png` are the map (641 KB). `tools/vancouver/bake.py` bakes them and names the sources.
- `window/van-roads.png` holds the main roads (650 KB): motorway to tertiary with links, from OpenStreetMap (ODbL). `tools/vancouver/roads.py` bakes it; `osm.py` downloads 30 MB in 24 small queries to a cache outside the repo. The toy never calls a map server.
- Each road texel (106 m) holds its nearest road as a straight line: the distance, the heading, the length along the road, and the class. `townVan()` in `window/src/shader.ts` reads four texels and takes the nearest line. Never blend or mipmap this texture.
- Bigger roads burn brighter. Bridges show over the water, with lamps and a pale deck. Tunnels are left out. Cars run along the real roads; on a one-way road they follow its heading.
- `window/van-streets.png` holds the small streets by district (160 KB), from OpenStreetMap. `tools/vancouver/streets.py` bakes it from 17,600 km of streets; the download is 39 MB.
- A district is a cell of about 425 m. It holds the grid that fits its real streets best: the heading, the spacing of both street families, the place of the nearest street of each, and how well the grid fits.
- `streetsVan()` in `window/src/shader.ts` draws that grid. Where streets wind and no grid fits, irregular blocks of the same size stand in. So a small street is close to its real place, not exact. Never blend or mipmap this texture.
- `window/van-lights.png` holds the lamp light by district (40 KB), from OpenStreetMap's land use, tall buildings and street density. `tools/vancouver/lights.py` bakes it. The first tile is the light, up to 2.5 times a plain town street; the second is the yard share.
- Towers and shops burn bright and white; loose suburbs burn soft and orange. Docks and works have few, strong mast lights and no streets. `lights.py` holds the light each land use adds (`USES`).
- `loadVan()` puts both tiles in spare channels of the coast and land textures, so the shader makes no extra texture read.
- `tests/window-roads.test.mjs` checks the file sizes, three bridges, the cars' path, the street heading of three districts, and the light downtown, in houses and at the docks.
- `outsideFS({ van: true })` builds the map code into the outside pass. The usual pass compiles none of it.
- Rain on the pane is the shared Simulated wet pane, `shared/wetglass-sim.ts`. `window/src/wetpane.ts` feeds it the outside view in glass space. The cabin pass adds only the change that the drops make, so dry glass stays sharp. The air blows the drops aft. Without rain the pane does no work. Its rows are in `?dev`, group Simulated pane.
- The wing's shape is code: `window/src/wingplan.ts` holds the outline, the section, the bend and the winglet; `window/src/wing3.ts` builds the meshes. Seven slats, four flap surfaces, seven spoilers and four fairings are separate parts with real gaps. `tests/window-wing.test.mjs` checks the shape.
- The wing's skin is a shader in `window/src/wingskin.ts`: a bare grey middle, pale slats and spoilers, seams, rivets, access panels, a walkway line, stains and stencils. The stencils are Helvetica Neue Bold on a canvas texture; the right-hand seats mirror them back so they read correctly.
- The wing's light comes from the sun, the baked sky and the ground. The baked sky is clear, so `bakeEnv()` in `window/src/wing3.ts` adds the light of the clouds. The wing camera moves by less than a pixel each frame, and the resolve pass averages the frames, so the edges stay smooth. With reduced motion it stays still, and the edges are rougher.
- The parts answer the roll rate, not the bank: on the wing that drops, the aileron and the seven spoilers rise; on the wing that rises, the aileron goes down and the spoilers stay shut. The aileron stops at 11.5 degrees, where its nose would touch the lip. A dark seal on each spoiler fills the gap to the next one and turns with it.
- In calm air the wing flexes a little: about 7 cm at the tip, from a slow swell and a faint chop (`stepCalm()` in `window/src/main.ts`). The cabin does not move. Rough air replaces it, and reduced motion stops it.
- The fog by the wing is shared Rushing fog (`shared/fogvolume.js`), in the outside pass and on the wing. `fogShade()` in `window/src/shader.ts` gives it light and shade. In a storm the banks come and go. At Storm 0 to 0.3 the plane cuts through thin cloud for 4 to 12 s: about every 50 s in Broken, 25 s in Overcast, never in Clear or with reduced motion. `?fog=0` to `1` holds a level. Dev > Rushing fog tunes it.
- St Elmo's fire is rare (Tom, 2026-12-23: "Make it rare"). One deep fog bank in five gets it, for 5 to 10 s, at dusk, blue hour or night, in a storm above 0.55. Cozy's bank has the same odds. A strike on the plane lights it for about 2 s at any hour. `?elmo` keeps it lit in any deep fog. It draws thin violet streamers at 13 sharp points: the seven static wicks, five points on the winglet's trailing edge and the winglet's point (`fire()` in `window/src/wing3.ts`). Each point burns for about a second, then rests; a strike lights them all. A faint glow lies in the fog round each. No light is painted on the skin.
- `?vy=<km>` moves the track north. `?peer=x,y,z` leans the head. Both are for screenshots.
- The head lean, the track offset, the event and the time become Dev rows (decision `window.3` in `docs/plans/release-ready.md`). The URL flags keep working. The rows are not built yet.

## Direction

To write.

## Controls

<!-- gen:bar -->
Bar: v3, the Signal bar, over Bar v2 (`window/index.html`, `signal: true`). Written by hand on 2026-11-17.

| Slot | Holds |
|---|---|
| Choice | `Time`, stepper: Dawn, Morning, Noon, Afternoon, Golden hour, Dusk, Blue hour, Midnight |
| Actions | `Dim` (D): five levels of glass, then clear; `Beacon` (W): the wing light. Its beam, drops and mist stay fixed to the wing when the view moves; `Cozy` (Q): the worst weather for 40 s, then the earlier storm comes back. Cozy never saves the storm. |
| Slider | `Storm`, 0 to 1 |
| Settings, Outside | `Clouds` (Clear, Broken, Overcast); `Rain` (Off, Light, Heavy; a storm also brings rain); `Towns` (Few, Some, Many); `Aurora` |
| Settings, Cabin | `Seat` (Wing left, Wing right, Aft left, Aft right) |
| Settings, Sights | `Falling` (Meteor, Fireball, Impact); `Flying` (Rocket, Jet). A pick starts the sight; it stores nothing. The rocket burns for 75 s; then its engine cuts off, a dim point coasts on, the bell thins away, and the trail fades over 150 s. |
| Settings, Performance (Film trial) | `Look` (Lively, the default, or Film: 30 fps, a light frame blend and shutter blur from the head's turn; stored as `stimming.window.look`); Quality (Low, Standard, High). The toy has no Reset. |
| Key strip (Bar v2) | drag look around; scroll lean to the glass; click flash a storm; arrows fly the plane |
<!-- /gen:bar -->

| Input | Does |
|---|---|
| Click | Flash a storm. A click on the winglet calls a strike on the plane. |
| Drag | Look around. A drag on the shade pulls it. |
| Scroll, or pinch | Lean to the glass |
| Arrows | Left and right bank the plane. Up dives. Down climbs. |
| Shift and the arrows | Look around |
| + and - | Lean to the glass |

## Renderer and libraries

<!-- gen:stack -->
To write.
<!-- /gen:stack -->

## Shared modules

<!-- gen:shared -->
To write.
<!-- /gen:shared -->

## Files

<!-- gen:files -->
To write.
<!-- /gen:files -->

## Render pipeline

To write.

## Sound

To write.

## Quality and performance

Three steps (Tom, 2026-12-23: "lets also add three step quality settngs here"). The numbers are in `TIERS` in `window/src/main.ts`.

| Step | Canvas | Outside view | Cloud, storm tower and fog steps | Wing edges | Light probe |
|---|---|---|---|---|---|
| Low | Pixel ratio 1, under 0.9 MP | 0.75 of the canvas | 14, 28, 10 | 2x MSAA | Off: the still light |
| Standard | Pixel ratio up to 2, under 1.6 MP | 0.67 | 20, 40, 16 | 4x MSAA | One face each 0.25 s |
| High | The screen's own ratio, up to 3 | 0.75 | 26, 64, 16 | 4x MSAA | One face each 0.08 s, and bounce between wing and winglet |

Low is this toy's own step, stored as `stimming.window.quality`. Standard and High set the site-wide Quality. A site change does not move a toy on Low. The toy never changes the step by itself.

### Light probe

`window/src/probe.ts` draws the outside in six 16-pixel faces around the plane (Tom, 2026-12-23: "Build the light probe"). It turns them into nine colours that light the wing softly.

- A new hour or place redraws all six faces at once. Other changes ease over 0.5 s.
- The gains `SKY_K`, `SUN_LAND` and `TOWN_LAND` hold the wing near its approved brightness.
- Lightning, fog and reflections keep their own lights.
- The window frame takes half its soft light from the probe and half from the view (Tom, 2026-12-23: "Add the cabin light"). So the sill gets the sky's light and the head gets the light from below.
- The wall and the window's glow follow the probe against its own average of the last minute (`createSwing()`). So a storm or a thick cloud darkens the cabin, then the eye adapts. At night the lamps hold the wall steady.
- Reduced motion, or a device without float render targets, keeps the still light.

## State and storage

To write.

## Attributions

To write.

## Tests and QA

To write.

## Known issues

To write.

## Legacy build

None. The Classic build `legacy.html` went on 2026-11-30 (Tom: "we will sunset and take off any of the classic variations -- ALL of them"); git keeps it. Its compare page (`compare.html`) went with it.

## History

To write.
