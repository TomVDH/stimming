# Sonder (`sonder/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Sonder /ˈsɔndər/ |
| Motto | Every lit window is a life as full as yours. / None |
| Shelf | Main, number 112 |
| Stage | none |
| Series | Vistas |
| Accent | `oklch(0.82 0.1 75)` |
| Sound | Yes |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A night view of a glass tower, close enough to see into its rooms.
Each lit window is a room with furniture, a lamp and sometimes a person.
A hand moves the camera along the tower, taps a window to work its shutters, and lets slow TV cut between shots.

## Rules

- WebGPU is primary (Tom, 2026-12-21). Make and verify fixes in `gpu/main.js` and its modules first. `/sonder/` uses `shared/backend.js` and runs the same TSL scene on WebGL2 when needed. `?gpu` and `?gl` force a backend. `next.html` forwards to the main page.
- `webgl.html` runs the older GLSL implementation in `main.js`. `?psx`, `?egg` and `?main` open it for their special previews. The GLSL shader keys and compile instructions below apply to that implementation.

- The main page draws rooms in a shader. Keep new room things as set rows in `shared/megacity/near/sets.js` where possible.
- `gpu/spike-interiors.html?gpu&surface&seed=7` compares one tower. A draws 3D rooms with the room shader's materials and lighting. B uses the original shader. Omit `surface` to walk inside the separate 3D model with baked lighting. Neither trial runs on the main page.
- `near/layout.js` furnishes each room once, before drawing. Each piece claims its space, so no two overlap. The shader reads the result and picks no furniture. A new piece needs a set row and a rule there; `tests/sonder-layout.test.mjs` checks the rules.
- Bump the shader cache key (`rooms-near-N`, `rooms-slab-N`) on every shader change.
- A room has one record for all its windows: `plans.shell` from `vanPlans`, read as `tShell`. It holds the wing, the front, the glass runs and the front's pitch. Never derive these per face.
- Style choices take the room's seed or the tower's key (`uRoomShell.z`). `uRoomSlot.x` belongs to one face.
- Compile with `compileFor`: it sets the scene target, so each shader compiles once.
- Contact sheet: `sonder/sheet.html`. A new set or figure needs a line in `sonder/sheet-items.js`; `tests/sonder-sheet.test.mjs` fails without it. A new balcony piece goes in `BALCONY` and a new light fixture in `LAMPS`: the sheet lists both by itself. `sonder/sheet-order.js` gives each item one room and one object type, so a new set also needs a place there; the sheet opens by either (`#room-bedroom`, `#type-beds`). `sheet-patch.js` replaces exact lines of the room shader and `balconyDecor`: change them there too when the test says so.
- Sofa comparison: `sonder/sheet.html#type-seats` → **Compare 3D** for sets 75, 106 and 107 and their second fabrics. `sheet-compare.html` draws one living room with the main room shader and the tower's `surfaceTrial`. Both read the same layout and window address. The tower picks cloth from that address, so colours can differ from the sheet thumbnail. Glass reflection, fog and distortion are off. Drag either picture or press Left or Right to turn both. Home resets the view.
- The hybrid reads cushion centres from the room's contact boxes for the cloth choice. `tests/sonder-cushions.html` compares the colour at ten cushion centres on WebGPU. Add `?gl` for WebGL2.
- The hybrid draws opaque furniture once into a depth texture and a half-float texture at the drawing buffer size. `record(camera)` stores the surface normal, room number and a key for the contact box and finish. Use nearest filtering: adjacent pixels can belong to different rooms. Both panes of a corner read the same room record. The glass ignores a hit from a different room.
- The full `rmRoom` shader runs on the glass. It uses that hit and the contact boxes for the furniture and keeps the original door states, hall light, fixtures, figures and stars. It still traces mirrors, plants, clear profiles and the objects in the window the ray crosses. The shader decides when a ray through a second pane can see the city. No room walls or exit panes go into the furniture pass.
- `profilePicks` reads shapes and turns once on the active GPU. `profilePlans` keeps those choices across detail changes. The inspection mesh uses the preselected sill arrangement. The hybrid supplies both arrangements and lets `rmRoom` select one per window. Fixed shapes keep their specified variant. Distant rooms still use simple shapes.
- `tests/sonder-room-light.html?gpu` and `?gl` compare the seed 7 tower at 250, 1200 and 71 mm. The dark living room on floor 30 gets light from the hall. The red living room on floor 37 has its own lamp. The test reports peak channel values and mean absolute RGB differences on a 0 to 255 scale.
- `tests/sonder-city.html?gpu` and `?gl` run the full city bench, then compare the original, the hybrid on the main tower and the hybrid on all four nearby towers. Keep the tab visible. Add `&tower=2` to change the visit (0 to 4). Each pair gives two medians in ms, 24 GPU-completed draws each. The RGB differences include moving grain. The test restores the original materials and camera.
- The four towers share a furniture pass and contact table. The room number comes from the book and must fit the half-float texture exactly (1 to 2048). For generated neighbours the shell record identifies the main front, which can differ from the window that owns the room. Shops, offices and distant light rooms keep their original shaders.
- `node tools/sonder-furniture.mjs 7 --rows` checks every set and fixture in isolation. It forces all four variants for each variable profile and checks geometry, contact boxes and paint IDs. It then builds both detail levels of the seed 7 tower with the first variants as a baseline. Omit `--rows` for totals. Street sets run in isolation only. Use the browser comparison for the GPU choices and visual checks.
- Two room shaders: `rooms-lite-N` (box, paint, lamp, glass; no furniture) and `rooms-near-N` (full). A cold load shows the light one after 1.2 s, and the full one dissolves in when it is ready. The cuts wait for the full one (`field.lite`).
- Neighbours switch to light rooms above 24 cm per pixel and back below 20 cm. The hero keeps full rooms after loading. The TSL mirror uses light rooms and restores the full geometry for its six views.
- Bump both keys when the window code they share changes.
- Never write to a shader array at a running index from many places: D3D11 took 10 s more over it. Read the list from a texture instead (`tLayout`).
- A tower stays `held` until its shader is ready. Drawing it earlier freezes the page for the whole compile.
- A change in `shared/megacity/` needs its own bean and Tom's yes. Only Sonder imports `vancouver.js`, `near/rooms.js`, `near/layout.js` and `near/sets.js` (checked 2026-12-14).
- Keep Tom's stored Dev values and the tap, hold and drag controls.
- The hero tower is never the pair kind (two stacks on one podium; Tom, 2026-12-15). A neighbour may be.
- Every tower's shell follows its rooms (`follow` in `VAN_TOWERS`; Tom, 2026-12-17). Read a floor's bays with `baysAt(face, floor)`, not `face.cols`.
- The corner tower has a lift and stair strip up its back face (`strip` in `VAN_TOWERS`; Tom, 2026-12-17). The plans keep those bays free on every floor. The other kinds wait for Tom's yes.
- Through a corner room the real city shows: the glass leaves a hole where a ray crosses both windows (Tom, 2026-12-17).
- The sky garden is parked (`SKY_GARDEN = false` in `shared/megacity/vancouver.js`). Do not bring it back without Tom.
- The toy has a 15 MB size limit (Tom, 2026-12-17; about 3.8 MB now: sound 2.5 MB, scripts 0.3 MB, Megacity modules 0.6 MB, TV loops 0.45 MB).
- A home's people come from its number and its tower's seed, so they are the same from every side and on every light change. A story holds for lit and dark: it has one line for each.
- The lives labels change their alignment with the zoom (Tom, 2026-12-17: "more displayed and aligned differently depending on zoom levels always"). Far: columns beside the tower, with a line to each window. Middle: under or level with the window. Close: a caption for the homes in view, and a card for the one in the middle. At most five homes show at once; the next five follow until each in view has had a turn (Tom, 2026-12-17: "no more than 5 at the same time").
- A story states plain facts about an ordinary life. No jokes, reassurance, brand names or real people. Avoid he and she: names do not carry a gender.
- Check in the Browser pane only. Agents never launch Playwright or headless capture.

## Direction

- Night, close, calm. The picture is a tower, not a city map.
- Neighbouring rooms differ: paint, wall art, ceiling, fixtures, shelf things and balcony props never repeat beside or below each other.
- Lit rooms burn at bright, evening or one-lamp level, lower later in the night.
- Red aircraft lights swell slowly and never go out.
- Slabs are rounded, and concrete is rough and uneven.
- Day mode stays out of this release.
- Out: brand names, quips in copy, a sky garden floor for now.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | Lives (`L`): names and lives beside the windows, off by default |
| Slider | Light changes: how often windows turn on and off. Window light |
| How to play | "Tap a window to work its shutters." |
| Settings | Focus (tower, neighbour, far towers, city, point), Light changes, Window light, then Quality and Reset |
| Dev (`?dev`) | Tower, Slow TV, Hand and weight, Time and weather, Night light, Picture, Film and Lens. The GLSL page also has Save and reset, Room dimmer, camera, Sky, Rain, Snow and Street controls |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Tap works a window's shutters; hold lights the room at full; twice starts a party, three times a light show |
| Bar | Opening Settings or any bar control does not break off the opening cut; a drag, a key or the wheel on the picture does, and the view then eases over to the hand for about two seconds while the name fades out in a third of a second |
| Focus | Tower by default, not stored between visits; it reads the face at the middle of the picture five times a second |
| Drag | Press to catch the view. Drag vertically to climb, sideways to turn. Release in motion for a slow glide, pause to stop. Right-drag shifts the view; Shift-drag sends a wave of lights |
| Nudge | One line, with the hold glyph: "Long press on an apartment to turn the lights on" (`toys.json`) |
| Keys | Up and Down move one floor, Page keys ten, Home and End to the ends, Left and Right turn 5 degrees, `I` twice opens the article, `L` shows names and lives |
| Wheel and pinch | Zoom towards the pointer or the centre of two fingers. Move both fingers to reframe. Lift one to continue dragging |

On WebGPU, the tower follows the direction of a turn across the frame. It holds its place when you stop. Wide shots leave space ahead of the turn; close-ups keep the window near the centre. Sway slows while aiming and shrinks on a long lens. Reduced motion removes sway, glide and spring easing. Dev → Hand and weight tunes turn, drag and zoom speed, weight, glide, swivel framing, mouse lean and sway.

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | `three` 0.186.1 WebGPURenderer and TSL, BloomNode, SMAANode and FXAANode. `webgl.html` uses `three` 0.170.0 and EffectComposer |
| Importmap | Word for word |
<!-- /gen:stack -->

Tower, rooms and far field are one scene with a post chain, so three.js is the right tier (`docs/stack.md`).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `pageReady`, `stage`, `buildSteps`, `idle`, `pixelRatio`, `onQuality`, `quality`, `reduced`, `onReducedChange` |
| `shared/loadwatch.js` | `loadWatch` |
| `shared/intro.js` | `intro` |
| `shared/three-post.js` | `bloomPass`, `bokehPass`, `filmGrade` |
| `shared/devrows.js` | `moduleRows`, `readRows` |
| `shared/film-gl.js`, `shared/film-dev.js` | `makeFilm`, `filmRows` |
| `shared/megacity/near/rooms.js` | `makeRoomBook`, `roomParty`, `setClock`, `GLASS`, `glassSync`, `DIM` (and the room, slab and decor shader patches) |
| `shared/megacity/near/folk.js`, `near/sets.js` | `makeFolk`, the room sets |
| `shared/megacity/near/kitchen.js` | Kitchens: four layouts a wall as boxes, and one function that paints fronts, worktops, tiles, oven, hob, sink, fridge and hood (materials 31 to 34) |
| `shared/megacity/near/furniture.js` | The main furniture: sofas, armchairs, beds, low and dining tables, TV unit, bookcase, desks, a few boxes each; one painter for cloth, bedding, wood, cabinet fronts and bookshelves (materials 90 to 95). The room's number picks the kind and the finish |
| `shared/megacity/near/surfaces.js` | The room's own surfaces: twelve wall paints, twelve feature walls, eight wallpapers, ten ceilings, skirting, architraves and ten door styles. A flat's doors share one style and colour. The hall behind a doorway uses the same doors |
| `shared/megacity/near/tech.js` | Screens, computers and offices (materials 97 and 98): TVs and their frames, home desks, office desks, what each screen shows, and eight office ceilings with their lamps. |
| `shared/megacity/near/bedroom.js` | Bedrooms and rugs (materials 98.6 to 98.9): beds, bedside tables, wardrobes and wall pieces, each its own set; `layout.js` deals and places them by the room's number. |
| `shared/megacity/near/shop.js` | Shops and the lobby (material 99, kinds in steps of 0.05): the sets each place of each street room picks from, the goods on shelves, and one painter a kind. Three shop signs stand for several kinds each; the room's number picks. |
| `shared/megacity/near/uses.js` | The room shader as four programs: living rooms, bedrooms, street rooms and offices. Each one drops the painters its rooms never use (`UNSEEN`) and compiles on its own thread. `field.js` sorts each face's windows into one geometry group for each program. A new set in a room needs its painter in that program: `tests/sonder-uses.test.mjs` checks this |
| `shared/megacity/near/balcony.js` | `BALCONY`: what stands on a balcony, each kind in several versions, as real geometry. `balconyDecor` in `vancouver.js` places them by their `odds` and `size`, on balconies and roofs. Its mesh is cut into bands of 24 m, so a close view draws only the bands in its frame. `tests/sonder-balcony.test.mjs` checks widths and vertex counts |
| `shared/megacity/near/lamps.js` | `LAMPS`: light fixtures as data, number 19 and up: pendants, ceiling lights, wall lights, standing lamps, neon signs. Each says where its light comes from and how much goes up, sideways and down. One loop, `rmLampSet`, draws them. `layRoom` deals them with the older fixtures, by the room's light (`LIGHTS` in `layout.js`) |
| `shared/megacity/near/hobby.js` | `HOBBIES`: pieces by a home's back wall (pianos, guitars, a bike, an aquarium, a plant rack and more), each its own set; `layout.js` deals them. |
| `shared/megacity/near/sill.js` | The things by the glass: 28 sets of real shapes, two a window code, and the painter for radios, photographs, aquariums and book piles (materials 45 to 49) |
| `shared/megacity/near/turned.js` | Turned shapes as data: lamps, bottles, glasses, candles, bowls, teapots, vases, stools (materials 50 and up, four shapes a group) |
| `shared/megacity/near/props.js` | Pieces a box cannot draw, traced inside their box: plants, standing mirrors, drawer fronts (materials 35 to 44) |
| `shared/megacity/near/art.js` | `PICTURES`, `FRAMES`, `drawArt`: the wall pictures in one texture (drawn ones, then toy stills), and the frames |
| `shared/megacity/near/layout.js` | `layRoom`, `makeLayouts` (through `makeRoomBook().furnish`) |
| `shared/megacity/vancouver.js` | `makeVanTower`, `vanTowerFar`, `surfacePatch`, `VAN_TOWERS`, `VAN_PAINT` |
| `shared/megacity/city.js` | `makeMegacity` |
| `shared/output.js`, `shared/slowtv.js`, `shared/daytime.js`, `shared/weather.js` | `OUTPUT`, `slowTV`, `dayAt`, `weather` |
| `shared/catalog/article.js` | `makeArticle` |
| `shared/sky.js`, `shared/tarp.js`, `shared/glsl-prune.js`, `shared/flashguard-three.js` | sky, tarp, shader pruning, flash guard |
| `shared/water.js` | `WATER` (the inlet) |
<!-- /gen:shared -->

Local copies of shared code: `sonder/precip.js` (rain and snow) and `sonder/street.js` (wet street) are Sonder's own versions of weather effects. Candidates for `shared/weather.js`. See `docs/plans/modularize.md`.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | | Main WebGPU page and importmap |
| `gpu/main.js` | | Primary renderer, controls, camera, cuts, loop, load and slow-frame rungs |
| `windows.js` | | Shutters, held lights, parties and tower shows for both implementations |
| `main.js` | | GLSL implementation for `webgl.html` |
| `field.js` | 640 | Near towers, far field in 16 slices, `inView`. A slice draws only if a tower on the current tier meets the view |
| `visibility.js` | | Both renderers test glass faces and balcony bands against the view. Decor and bulbs use the original triangles up close and two simpler index sets at 2 and 6 cm per pixel, with a 10% margin. Each city copy draws only the buildings and vehicles in view. Mirror captures restore every instance and full detail |
| `life.js` | 439 | Window lights, dimmer, blinds, near and mid clocks |
| `lives.js` | 438 | The lives layer: households, labels by zoom, the card |
| `lives-text.js` | 66 | The stories. Generated: `node tools/sonder-lives.mjs [batch.csv]` writes it from `docs/toys/sonder-lives/lives.csv` |
| `shots.js` | 153 | Slow-TV cuts and rare rooms |
| `precip.js` | 142 | Rain and snow |
| `sound.js`, `sound/` | 91 | Five ambience loops, concert on demand |
| `viewer.js`, `viewer.html` | 144 | Tower model viewer |
| `sky.js` | 83 | Sky, with the cloud sheet from `shared/sky.js`, lit by the city; no clouds on the low tier |
| `bench.js` | 68 | `?bench` timing table |
| `pick.js` | 71 | Window picking |
| `tv.js` | 53 | TV loops, armed after the first frame |
| `street.js` | 27 | Wet street |
| `northshore.js`, `northshore-dem.js` | 198, 7 | The North Shore mountains and the inlet, from real elevations (`tools/sonder-dem.mjs`) |
| `mix.js`, `article.js` | 14, 8 | Sound mix; the article |
<!-- /gen:files -->

## Render pipeline

`gpu/post.js` runs the TSL picture chain. Only the scene uses 4× MSAA. Bokeh, bloom, grade and edge smoothing use single-sample targets. The TSL slab shader interpolates the same `aRoom` coordinates and curved normals as the GLSL version. The table below describes the GLSL composer.

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Scene target with depth | Room shader (`rmWindow`, `rmRoom`), slab patch, far field shader, surface patch | Draws towers, rooms, far city, rain, street. Only this target uses 4× MSAA (off for PSX) |
| Bokeh | Composer target | `bokehPass` | Depth of field; blur stops growing past 250 mm; the pass is off when the lens blurs under a pixel |
| Bloom | Composer target | `UnrealBloomPass` | Lamps and red lights |
| Grade | Composer target | `filmGrade` | Exposure, grade, grain. Picture › Night shadows eases contrast and lifts the shadow tint after dusk. Zero restores the original grade |
| Output | Screen | Output pass | Tone map and colour space |
| SMAA, FXAA | Screen | `SMAAPass`, `FXAAShader` | Edges; the Edges setting picks one or none; the dither is a last pass |
| Film | Overlay | `makeFilm` | Film look on an even beat; off by default (Tom, 2026-12-15), the Look setting turns it on |

### Uniforms

Tuned in the Dev sheet: exposure, bloom, bloom threshold, grain, city glow, cloud cover, city glow on clouds, sky light, glass sheen, room dimmer, bokeh size, stop, focus offset.

## Sound

| | |
|---|---|
| Graph | Own context in `sonder/sound.js` (drift) |
| Engine | Samples (mp3, 48 to 64 kbps) |
| Voices | night, road, street, roof loops by time and view; concert starts when its show is due |
| Load | Every file fetches and decodes in an offline context once the opening starts, with the sound off, so the switch finds them ready |
| Default | On from the intro, 25% quieter than before (the mix is 0.3 of full); a stored choice wins; a browser may hold the audio until the first click |
| Sleep | Context suspends with the page |

## Quality and performance

| | |
|---|---|
| Pixel ratio | Main page: `shared/detail.js`, scales 1, 0.85, 0.7. On automatic scale, High falls back to the Standard pixel budget. Low caps the base at one pixel per CSS pixel. Dev render scale supplies its own base. |
| Slow-frame step | Main page: after 4 s, 2 s below 38 fps steps down. The watch includes Slow TV and skips intentional Film waits. A Quality change resets it. The older GLSL page has its own four rungs. |
| Frame queue | Native WebGPU allows two unfinished frames in play. When both slots are busy the next draw waits, then takes the latest input. `?bench` measures the chosen resolution without automatic steps. |
| Idle | Slow TV stops the loop at sleep. The main page's `?bench` draws fixed views without starting the TV loops or preloading sound. |
| Texture updates | Above 7 cm per pixel at the hero, figure rows refresh at least 120 ms apart and TVs at most 10 times a second. Only changed video frames update the TV texture |
| WebGPU measurements | See [release plan, wave 0](../plans/sonder-release.md#wave-0-measure-first) for fixed views in the pane. |
| Earlier GLSL measurements | RTX 3070, D3D11: light rooms at 3.8 to 4.5 s, full rooms at 16.6 to 17.5 s. Medium, 1291x1161: medians 8.4 to 11.2 ms. |
| Start-up | Shaders compile behind the intro (`compileAsync`), the bokeh pass runs until the page starts, and both edge passes draw once; the furniture layouts name the rare rooms, with no GPU read; TV loops arm after the first frame; the sound files decode ahead and the article loads once the opening starts, with no sound switched on; egg cards compile when an event fires |

## State and storage

| Key | Holds |
|---|---|
| `stimming.sonder.sound` | Sound on or off |
| `stimming.sonder.visit` | Visit count, turns the tower layout (mod 5) |
| `stimming.sonder.look` | Film look, lively or not |

Dev values persist through `devrows`.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| Five ambience loops, by freesound_community, davidgallie and others (`CREDITS.md`) | Audio | Pixabay Content License | Credits page |
| three.js 0.186.1 and 0.170.0 | Library | MIT | Credits page |

## Tests and QA

- `tests/sonder-life.test.mjs`, `sonder-lives.test.mjs`, `sonder-pick.test.mjs`, `sonder-plans.test.mjs`, `sonder-sound.test.mjs`, `sonder-units.test.mjs`, `rooms.test.mjs`, `vancouver.test.mjs`.
- Run `node --test tests/sonder*.mjs tests/rooms*.mjs tests/vancouver.test.mjs` after each change.
- Check `?dev` and `?bench` in the Browser pane.

## Known issues

- Walls, ceilings, dimmer levels, rounded slabs and roof lights wait for Tom's eye (bean `stimming-qp1w`).
- High still exceeds the frame budget. The phone check and a sustained run in play remain open.
- Dark-room fixture skip and per-face decor hiding are not done.
- Plant outlines (plan 3.3) and the 3.4 sky garden redo are open.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-msj1` |
| Plans | `docs/plans/sonder-release.md`, `sonder-fidelity.md`, `sonder-items.md` |
| Version | 0.1 |
