# Gas giant dive (`gasgiant/`)

| | |
|---|---|
| Dutch | Duik in een gasreus /dœyk ɪn ən ˈɣɑsˌrøːs/ (draft) |
| Motto | There's a lot more down there. |
| Shelf | Main, number 93, alpha, toy version 1.5, rare on the Clock (Tom, 2026-11-30) |
| Stage | Alpha (Tom, 2026-11-30) |
| Series | None |
| Accent | `oklch(0.74 0.12 185)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |
| Size | Supra S: up to 15 MB for the toy's own files |

## Idea

Idea 367, group C: approach a ringed planet from space, then fall from 260 km above the cloud tops to crush depth, 640 km down at about 1,000 bar. Bean `stimming-vxno`. Plan: [gasgiant.md](../plans/gasgiant.md).

## Rules

- One descent column. The capsule hangs where the hand lets go; the Depth slider takes it back up.
- After the approach, a held dive takes about 3 min 20 s to crush depth: fast in the sky, slow in the decks, a glide through the voids.
- Units are km and seconds; altitude counts from the 1 bar level. Thunder runs at 1.2 km/s, the speed of sound in hydrogen.
- No more than three flash starts a second, always. Lightning starts in the water, indigo, salt and last decks and the lightning nest; none under the last deck.
- The loop runs at full rate while the hand dives, the capsule moves or a flash runs. The bands flow and the storm turns at 30 fps until the toy sleeps.

## Direction

- The spark marks a stationary probe above the storm at 260 km. The camera closes on its black and white hull. The raymarched clouds appear before the camera reaches the probe. A short cut through black opens inside at the same altitude. Releasing during the cut finishes it at rest.
- The shell has a satin ceramic skin, a carbon shield, a recessed radiator and metal edges. GGX shading uses sunlight through the rings, reflected clouds and ice. The shared Flare lights the unresolved probe. Dev > Flare sets size, veil, streak and ghosts.
- Seen from a capsule window (Tom, 2026-11-23), after Window seat: an angled view across a curved wall, a machined bezel, a tapered liner, two panes. The window lights the cabin, with one bounce of its light off the liner and wall; a dim lamp behind the eye shows the metal and paint.
- Entry: between 200 and 110 km, while the capsule falls fast, plasma streams past the pane in Fire's flame colours. It lights the cabin and melts the frost.
- A fictional giant in green, teal and purple (Tom, 2026-11-23): mint zones, jade and teal belts, a purple storm with a magenta heart and teal filaments.
- Bright rings arch over the northern sky, seen from their unlit side. Warm sunlight passes through narrow bands of ice. The planet lights their underside blue. With the sun 61.4 degrees east of north and 10 degrees up, the outer A ring shades the far side of the storm. Three samples across the sun soften its shadow.
- A low sun at the side, 10 degrees up (Tom, 2026-11-23): the heads on the deck throw long shadows.
- From space, a 4,096 by 2,048 atlas wraps the globe. The atlas and the local map share the jet latitudes around the descent. The globe reads the march's storm map at cloud height. The raymarched storm uses a 3D cloud bake in the storm's own frame, after Star Chart's disc clouds. At load, 384 angles × 160 radial samples × 24 heights hold the banks and billows (RGBA8, 5.625 MiB). The volume wraps in angle and radial travel. Its lookup slides inward along a log spiral, faster around the eye. The march samples height relative to the sloping deck.
- The top deck (Tom, 2026-11-24): whole cover with no holes or breaks, in east-west bands with a few large swirls like Tornado alley's (Tom: "a couple of swirls that otherwise integrate into cloud bands"). A tile 4,096 km square, baked once at load, holds five whirls 300 to 840 km across; each drags the band lines round it and winds them into a calm core. One stands ahead of the start view. A step toward the sun lights each roll's sunward side. On the deck the sun leads; shade keeps little fill and takes a bruised violet in the folds, as under Tornado alley's storm base.
- Grandeur over the tops (Tom, 2026-11-24): far bands fade into the limb's teal over 1,100 km, brightest toward the sun; the haze over the deck glows with a 40 km scale height, so a band of atmosphere stands over the curve and fades into space.
- Twisters take Tornado alley's funnel light (Tom, 2026-11-24): a lit flank that falls off into the body, cool slate shade that darkens with depth, a darker top under the ceiling.
- The upper void's twisters are alien, tall and imposing (Tom, 2026-11-24), in three varieties: banded, wide, smooth. Each bakes once at load into an unrolled wall (angle across, height up). The march wraps the wall round a bent, swaying axis and turns it, so the collars spiral up; a girth wave climbs the column. The light stays live: normals from the wall, a rim toward the light, flashes. Fourteen stand ahead of the eye, 42 km tall (Tom, 2026-11-24): two up front, seven in the middle distance (110 to 250 km), five far off (320 to 850 km, seeded). One is a medium wedge; the rest are thin, and about half taper to a tip at the base wherever they stand (Tom, 2026-11-24). They are backlit: their light comes from behind them, as the eye sees them, and from above, so the rims glow. The backlight is volumetric: each sample measures the column between it and the light behind, so thin edges and wisps glow through and the core stays dark. The ceiling sags into a wall cloud round each top, and the top fades out in it, raggedly, so the ceiling shows through (Tom, 2026-11-24: soft edges). Over cloud a foot melts into the deck in a dust heap; over a hole in the deck the funnel tapers to a tip in the air (Tom, 2026-11-24). They cost about 0.6 ms a frame on the RTX 3070. The other voids keep their noise twisters.
- The default marches the two close funnels from the first frame. The 60 km split uses each column's original distance, so sway cannot switch a volume to a card. The same billows cast shadows along two paths: backlight through the rim and diffuse light from above across the spiral folds. Funnel rim adjusts the live backlight. Distant cards bake both light paths. A narrow port turns toward the nearest funnel. The wall cloud and dust keep the same width throughout the bake.
- Beyond 60 km the relief march stands in until the cards are ready. Each card is a vertical plane through the twister, square to the view. It turns slowly, bends in an S from a fixed foot, sways and churns at the edges. Two scrolled copies cross-fade to make the wall climb. The cards and near volumes share the wider girth, jade cores, mint rims and green reflected light at the foot. The body is opaque. Thin edges transmit backlight and catch flashes. The top fades into the sagging wall cloud.
- Ceiling funnels (Dev) pull the ceiling's own cloud down to the floor. Deck noise breaks up the wall as it turns. The far cube holds the density and the rolling bake turns it. Light taps shift per pixel to prevent banding. Funnel rim scales the backlight and side light. Funnels near and cards far uses ceiling funnels throughout the bake, then keeps only the close funnels in the density and rebuilds the cube.
- The upper void is 42 km tall, with a solid base (Tom, 2026-11-24). Narrow rifts let god rays in close by, wide breaks far off. The shafts are not the void's green: pearl under the ceiling, then rose-violet or ice blue by place; each tapers and fades as it falls. The haze is pale white near the eye; the void's green bleeds in with distance, and far shafts take it too. The brown deck under it stays mostly closed, with few breaks. Its towers fray at the rim and fade at each end, so no hard edge shows; near the window's end, 1,600 km out, cloud and haze melt into the end fog, so the far floor draws no line (Tom, 2026-11-24: soft edges). A far funnel's edge widens to about a pixel, so it does not stipple. The march settles over frames (Tom, 2026-11-24: far things dissolved into noise): each frame takes 15% new march over the last; a turn, a fast fall or a flash takes more. The jitter is interleaved gradient noise. The far view bakes (Tom, 2026-11-24: "bake the layer up to a certain distance"): past 25 km the march runs once into a cube map round the eye, 1,280 square per face, three jittered passes per strip, built in strips over a few frames once the eye hangs still and again when it moves 0.1 km. While the eye hangs still the bake rolls (Tom, 2026-11-24): a second cube builds one strip a frame, about 144 frames a pass, then the two swap and the view cross-fades over 1.5 s, so the baked clouds keep drifting. About 0.2 ms a frame; the second cube takes about 98 MB. Each frame then marches only the near 25 km and reads the bake past it; a second cube holds the depth where its clouds reach half cover, so a thin wisp does not hide a twister. The twisters stay live: past the near reach they go over the bake, opaque, tinted toward the horizon's colour by the haze in front, and hidden behind its clouds. While diving the march runs in full. At -20 km on the RTX 3070: 2.3 ms a frame against 4.9 ms. Dev: Render, Bake past, km (0 is off). The history is full size: the half-size march shifts its rays by a sub-pixel each frame (eight Halton steps), so a still view sharpens to near full detail. While the capsule moves, the march runs at 0.7 of its half size, about half the pixels; it returns to half size when the capsule stops (Tom, 2026-11-28).
- In orbit the capsule skims the tops to their horizon. Billows at three scales break up the feeder bands. The finest detail fades over distance. Thunderheads have overlapping round crowns on a broad base. Between 42 and 24 km the limb haze gives way to the gas between clouds. Wind bends the ice streaks around the crowns.
- A downdraft parts the ammonia banks below a short whiteout. At load a 144 × 144 × 112 RGBA8 volume (8.86 MiB on the GPU) stores their density, two light transmissions and rim relief. The march moves the fine billows and their shadows together. The pane takes less mist and rime here. The banks blend into the upper void ceiling from 0 to −4 km. Below the funnels the brown deck rises in rolls through the −40 km boundary.
- Near the eye the white deck shows relief at Juno's scale: popcorn heads and folded ridges along the bands, with shaded valleys (Tom, 2026-11-23).
- Three decks with a void under each of the upper two (Tom, 2026-11-23). Hourglass towers join each floor to its ceiling, far off in the haze.
- A deep, majestic, abyssal dive with much variance in the layers (Tom, 2026-11-23). Sixteen layers, top down (diagram: [gasgiant-layers.svg](../plans/gasgiant-layers.svg)):

| km | Layer | Kind |
|---|---|---|
| 40 to 22 | Haze lid | Thin teal sheets over the tops |
| 22 to 0 | Ammonia | White deck, popcorn heads and ridges |
| 0 to -40 | Upper void | Solid storm ceiling, coloured god rays near and far, towers, six alien twisters |
| -40 to -50 | Brown | Deck |
| -50 to -64 | Mushball fall | Void: slush hail falls in streaks |
| -64 to -92 | Water | Deck, lightning |
| -92 to -140 | Shelves | Violet sheets 16 km apart, some whole, some lace |
| -140 to -158 | Veil | Purple gauze |
| -158 to -230 | Nave | A forest of columns 72 km tall |
| -230 to -262 | Indigo | Heaped deck, lightning |
| -262 to -360 | Gyre | Void: colossal towers, a vast eyewall 440 km off, rays down its eye |
| -360 to -385 | Salt | Pale jade deck in long wave rows, lightning |
| -385 to -425 | Lightning nest | Void: floor-to-ceiling bolts, three flash starts a second |
| -425 to -470 | Stairs | Laminae 9 km apart, teal and violet by turns |
| -470 to -500 | Last | Dark magenta deck, tall heads, rare lightning |
| -500 to -640 | Dark | Clear gas; the light fails; the hull fails at -640 |

- The voids are expansive stretches, as in Tornado alley (Tom, 2026-11-23): in a void the eye sees to the horizon, 1,600 km, where floor and ceiling meet. Towers gather in clusters and lines with open plains between; some join floor and ceiling, some rise as plumes, some hang. Rain curtains hang from the ceilings; a rare twister drops at a curtain's edge (Tom, 2026-11-23).
- Light gets into the clouds (Tom, 2026-11-23): under the deck tops it comes down through the ceiling, slanted to the sun's side; thin parts glow, cores go dark.
- Each void's ceiling is a storm base after Tornado alley's (Tom, 2026-11-23): folded lumps on a warped field, broad rolls, scud; the lit floor lights the crests, the folds go black.
- God rays and scale (Tom, 2026-11-23): ragged breaks 20 to 40 km across cut through each void's ceiling and the deck above. Light falls through them in slanted shafts that glow in the gas, brightest toward the light, and lands in soft pools on the floors and towers; the rest lies in shade. From above, the top deck stays whole; a break in a lower deck opens onto the lit void below.
- Each layer tints the light. The light fades slowly through the abyss and fails under the last deck. The eye opens up to 8 times as the light fails; flashes dim to match.
- The window has two layers (Tom, 2026-11-23). Against it: the storm's near fog streams past, curtains and banks in the near 32 m after Window seat's, lit by the flashes from their bearing. On it: beads, runs and fog from the shared wet pane, frost in orbit, ammonia rime in the white deck, mist deep down, veils of hue and brightness, heat shimmer.
- Under stress the pane bows in and the view swells; from 120 km down long jagged cracks run in from the rim, branch and join in a web; each new crack jolts the capsule. At 640 km the hull fails: a burst, then black, and the toy wakes at the top.
- Inside a deck, flashes come three times as often.

## Controls

Bar v3, from the `bar` spec in `initPage()`.

| Slot | Holds |
|---|---|
| Actions | Dive (Space, hold) |
| Slider | Depth: one evenly spaced notch inside each of the 16 layers, between Orbit and Crush. Drag, tap or use the arrow keys to choose a destination. The thumb holds the destination during the glide and follows the capsule during a free dive. On narrow screens Depth is in Settings. |
| Settings | Quality (shared), Reset (back to the full planet) |

| Input | Does |
|---|---|
| Hold on the stage | Dives; the fall gains speed, the frame shakes |
| Release | The fall eases to a hang over about 3 s |
| Drag | Looks round: 25 degrees each way, 15 up and down; the head moves a little |
| Hover (mouse) | The head sways up to 2 cm with the pointer, as in Window seat; the aim follows a third of the way. Still under reduced motion |
| Scroll | Leans to the glass or back into the seat, as in Window seat; leaning in turns the angled view straight out through the port |
| Pinch (two fingers) | Leans, as the scroll does; a pinch never dives |
| Click | A short sink |
| Space (hold) | The same as a hold |

## Loading and state

- The opening view frames the planet against space. Hold Space or hold the stage to descend. Depth skips the approach. Reduced motion goes straight to orbit on press. `?planet` starts fresh, `?alt=260` starts in orbit. The seat moves closer in portrait. The map covers 16,000 km across. Its 1,024 samples per side fall about 1.4 km apart at the eye. The belts bend into three feeder arms that spiral down to a dark, closed cloud floor. The map clock runs at 7.5× in orbit and eases to 1.5× below the tops. The camera levels out during entry.
- At 42 km and above, the whole storm moves live. Below that, the first stop allocates the far-view cubes when the bake is on.
- On a turn, the history pass looks up each ray in the previous view. New edges use only the current image. A fast descent or a flash shortens the history.
- WebGPU runs the full dive by default. The four march zones (tops, top, mid, deep) link in parallel before the first frame. Over 12 km only the top deck renders: its cover is whole, so rays stop at its base (Tom, 2026-11-24: "only the layer that's visible renders"). Every zone's rays stop at its floor.
- Firefox, `?gl`, `?legacy`, the original `?bench` and a failed WebGPU start take WebGL2. On GL only the start zone links before the first frame. The others link in the background. The capsule holds at a zone's edge until it links. `?gpu` requires WebGPU. Device loss saves the spot and retries on GL.
- Both backends start the cards below 70 km during a held dive, on choosing the upper void with Depth, or on arrival near the void, one frame per animation frame. Three varieties each have 12 frames of 512 by 344 pixels. The bake clips each ray to the funnel's outer bound. RG8 holds light and alpha in 16.1 MiB with mips. Distance sets the mip level. Only `probe-flipbook.html` offers BC5 packing.
- A reload or a lost GPU context resumes at the same depth and look, within 30 minutes, in the same tab.

## Sound

Web Audio on the shared kit, muted by default. Wind through a low-pass that falls with pressure, buffets in the dive, a low hum that climbs with depth. Thunder from flashes within 45 km, late by distance at 1.2 km/s, scheduled on the audio clock. Mute and a hidden tab stop every pending sound; the context sleeps after the last one.

## Files

| File | Holds |
|---|---|
| `index.html` | Page skeleton |
| `src/main.ts` | Bar, capsule and eye, gestures, frame loop, ladder |
| `src/gpu.ts` | Native WebGPU pipelines, targets, uniform uploads, bakes and frame draws |
| `src/compile-gpu.mjs`, `gpu/*.json` | Offline translation of the GL passes to WGSL and binding tables |
| `src/world.ts` | Planet, decks, light table, ring profile, palette, shared GLSL |
| `src/orbit.ts` | Approach camera, weather atlas and globe shading |
| `src/probe.ts` | Exterior hull distance field, material response and glint |
| `src/map.ts` | Pass 1: bands, the storm, its wake. `FUNNEL_FS` bakes the cyclone volume. `FUNNEL` gives the map and march the same inflow. |
| `src/clouds.ts` | Pass 3: the cloud march, voids and towers (noise kit from Volcano); `marchFS(zone)` cuts it into four zone programs. `SWIRL_FS` bakes the top deck's swirl tile |
| `src/ammonia.ts` | Local ammonia density and light bake, moving edges and shading |
| `twisters.js` | The upper void's twisters: the wall bake (`WALL_FS`), their march (`TW_MARCH`), the ceiling sag and the foot dust (`TW_DECL`), and the set. The flipbook cards: their bake (`CARD_BAKE_FS`), BC5 packing (`CARD_ENC_FS`, `bakeCards()`) and shading (`CARD_GL`) |
| `probe-flipbook.html` | Dev probe (`noindex`): the cards alone over a painted void, timed |
| `src/sky.ts` | Space, sun, rings, limb haze |
| `src/post.ts` | Pass 4: the composite. The final grade |
| `src/cabin.ts` | The capsule: wall, bezel, liner, panes; the window's two layers (near fog copied from Window seat, wet pane from `shared/wetglass.js`), cracks, the crush |
| `src/bolts.ts` | Lightning timing |
| `src/sound.ts` | Web Audio |

Dev: `?dev` shows the Dev sheet (Tom, 2026-11-23), in groups: Go to (any layer); View (window frame on or off: off takes away wall, bezel, liner, panes and the pane's weather, so the clouds fill the screen; pitch, yaw past the drag's limits); Render (pixels auto or native, clouds at half or full size, steps 1x to 2x, bake past); Twisters (draw as the relief march, flipbook cards, marched near and cards far, ceiling funnels, or funnels near and cards far; near within, km; card light; funnel rim); Sun (azimuth, elevation); Exposure (exposure, eye gain cap); Clouds (light into cloud, ambient, floor bounce, haze reach, god rays); Storm (flash strength); Window (near fog, drops, pane fog, cracks by depth, off or full); Window effects (Tom, 2026-11-24: frost, entry glow, wipes, rime, rain and drops, pane fog, heat shimmer, near fog, each by depth, off or full); Window timing (crush length, wipe rise and speed, frost melt and return, crack jolt, near fog rush); Window play (crush, entry burn and crack jolt on demand; the crush preview does not return to the top); Reset. The values persist, and apply without `?dev` too.

Links: `?bench` times the frame by depth and by part: default settings (stored ones are neither read nor written), 1.5 MP, forced frames, a table to copy (`src/bench.ts`, `src/benchmode.ts`); `?alt=-14` starts at that height; `?out` shows the outside with no cabin; `?qa` exposes the state as `__gg`, times each shader link, and `__gg.bench(n)` times n frames on the GPU. `__gg.tune(id, v)` sets a dev value; `__gg.dbg` shows one light term on the clouds (1 slope, 2 fold, 3 sun, 4 inner, 5 sky and diffuse) or 9, a twister at every curtain.

## QA

After editing a shader or an included shared chunk, run `npm run build`, then `node gasgiant/src/compile-gpu.mjs` from the repo root. Commit the generated `gpu/*.json` with the sources. The offline tools on PATH are glslangValidator 16.6.0, spirv-opt 2026.3 and naga-cli 27.0.0. Pages and browsers need none of them.

`?qa` exposes `__gg.backend`. Use `await __gg.gpuBench(10)` on WebGPU or `__gg.bench(10)` on GL to time ten draws with a GPU wait after each. `?alt=65&out&qa` skips the window for cloud checks.

Stills: `docs/qa/gasgiant/`.
