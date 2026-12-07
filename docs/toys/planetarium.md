# Planetarium (`planetarium/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Planetarium |
| Motto | Every world keeps its own hours. |
| Shelf | Lab, Other, until `stimming-gy43` adds the Out there series |
| Stage | Alpha |
| Series | Out there (planned, `stimming-gy43`) |
| Accent | `oklch(0.74 0.1 240)`, Earth blue |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

The worlds of the Solar System, one at a time, in true 3D. Each world turns at its true rate, sped up, with its true tilt, lit by the Sun from the side.
A tap starts the world's own weather. A drag orbits the world and the wheel zooms. The crest views, a swing to a backlit crescent, wait under Dev until each world has its own.

## Rules

- The MVP is Earth with the Moon as its sub-view, and Saturn. Plan: `docs/plans/planetarium.md`.
- Moons are sub-views of their world, never tray entries.
- Both backends draw the same picture: check `?gl` and `?gpu`. No compute in the MVP.
- The card, article, zoom rail and turn clock come from `shared/catalog/` (bean `stimming-2gks`). The renderer, weather, tray glyphs and orbit mark stay in the toy.
- Each downloaded map needs Tom's yes (file, source, size, licence) and a `CREDITS.md` row.
- S tier: the S tier size budget applies (`AGENTS.md`, hard rule 12).

## Direction

- True tilt, Sun from the side, Star Chart's four zoom stops. The long lens is a backlit quarter crescent after Interstellar's Saturn shot.
- Slow, heavy camera motion. Reduced motion jumps.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/plans/bar-v3.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `world` (tray, W opens, W closes): the world tray, one ribbon in groups. `turn` (T): Real time, ×5, ×10, ×25, ×100; each press shows the turn clock for 12 s. `info` (I): the card; again, the article |
| Slider | None |
| How to play | W, [ and ], T, L, scroll, drag, I |
| Settings | Quality |
| Dev (`?dev`) | Zoom: Zoom weight. Long lens: Phase angle, Lens, Size, Across, Up, Blade. Wide: Phase angle, Lens, Size, Across, Up, Sink. Earth: Season (Today, January, July), Glint, Air, Clouds, Relief. Zoom: Views (Orbit, Crest). Sun: Flare. Card: Card style, Card (plays the card now). All rows but Card persist |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet (step 8) |
| Drag | Orbits the eye round the world; the Sun stays put, so the eye can go round to the night side. Half a turn per stage height, slower close in so the ground keeps up with the hand. The eye stays within 83° of the orbit plane, 63° at the nearest zoom. Crest views: the height stays near the stop's eye, ±20° wide, ±11° at the long lens. Released, the view stays where it is left |
| Wheel, pinch | Zoom, the wheel inverted as Star Chart's: in to about 700 km above the ground, out to ×32. Crest views: the full view and wide hold a push (sticky stops); near a stop a magnet pulls to it |
| Rail | A click springs to that zoom and brings back the stop's own eye |
| Keys | W opens the world tray; [ and ] step worlds; T steps the turn speed; L goes back to the full view (crest views: steps full, wide, long lens and brings back the stop's own eye); - and = zoom out and in; I shows the card, then the article; Escape shuts the article |
| Tilt | Nothing |

## Camera

Two views, picked by Dev › Zoom › Views (Tom, 2026-12-06: plain controls for now; each world gets its own crest views later).

- Orbit (default): the full view's eye and lens, nearer or farther. z 2 is the full view; below it the eye closes in, ×3.7 a step, to ×14 at z 0; past it the view pulls back to ×32. One follower pair with a 0.12 s time constant, no stops. The rail reads `near ×N` or `full ×N` and hides the stop notches.
- Crest: Star Chart's zoom, ported: two critically damped followers, sticky stops, magnets, the rail, as below.

| Stop | z | Framing (Dev rows) |
|---|---|---|
| Long lens | 0 | Phase 160°, lens 9°, size 1.5, across 0.8, up −0.75; the equator plane opens by the blade, 4° |
| Wide | 1 | Phase 115°, lens 16°, size 0.95, across 0.45, up −0.35, sink 0.55 |
| Full | 2 | Phase 60°, lens 25°; the world's box fills 66 % of the open stage |
| Pull back | 2 to 6 | The full view, ×1 to ×32 |

- Swing: between stops the eye swings round the world, away from the Sun, to the stop's phase angle. It sinks toward the equator plane on the full view's side, so Saturn's ring face does not flip.
- Sizes and lenses blend on a log scale. A view offset places the world's centre.
- Sway: a slow two-sine drift, full at the long lens, half at wide, none on the full view. Off under reduced motion.
- Glide in: each visit opens at ×32 and glides in over 6.5 s on an S-curve, 400 ms after the intro. The card plays 2 s after it lands.
- The card plays on each arrival at the full view, except the same world's card from far out or a small wobble.
- Orbit: the drag adds an offset to the stop's eye, round the orbit plane's pole and toward it. The wheel and pinch keep it; L and the rail ease it home the short way in about 2 s.

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Compute |
| Tier | three.js WebGPU (TSL), WebGL2 backend as the fallback |
| Libraries | three 0.186.1 (`three/webgpu`, `three/tsl`) |
| Importmap | Word for word Galaxy's block |
<!-- /gen:stack -->

True 3D with a moving camera, on the WebGPU stack Cauldron and Beer pour use; the MVP uses no compute.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `reduced`, `onReducedChange`, `oklchLinear`, `stage`, `pageReady` |
| `shared/intro.js` | `intro` |
| `shared/detail.js` | `detail` |
| `shared/catalog/card.js` | `makeCard`, `CARD_STYLES` |
| `shared/catalog/article.js` | `makeArticle` |
| `shared/catalog/clock.js` | `makeClock` |
| `shared/catalog/rail.js` | `makeRail` |
<!-- /gen:shared -->

`src/backend.ts` is a copy of `cauldron/src/backend.ts` (the backend rule and `visibleDeadline`).

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 69 | The page |
| `src/main.ts` | 175 | Boot: the view, the globes, the rig, the rail, the loop, the bar's handlers, the card and the clock |
| `src/setup.ts` | 23 | The stage, the canvas, storage, the intro and its end |
| `src/state.ts` | 15 | The picked world and turn speed |
| `src/backend.ts` | 28 | WebGPU or WebGL2, and the start deadline |
| `src/turn.ts` | 34 | The turn rule: true rate, sped up per body |
| `src/loop.ts` | 59 | The frame loop; a hold keeps drift frames while the clock shows |
| `src/qa.ts` | 6 | `window.__planetarium` |
| `src/view/view.ts` | 88 | Renderer, scene, the Sun's light; places the camera from a pose |
| `src/view/zoom.ts` | 83 | The zoom's maths: stop weights, pull back, the orbit's scale, followers, glide, swing, lens distance |
| `src/view/rig.ts` | 253 | The camera rig: the plain orbit and zoom, or the crest views' stops, swing and sway; glide in |
| `src/view/input.ts` | 66 | Drag, wheel and pinch on the stage |
| `src/world/bodies.ts` | 45 | The worlds' sizes, shapes, tilts, days, distances and axes |
| `src/world/globe.ts` | 31 | A world's globe: shape, tilt, turn; the grey test globe until it has a surface |
| `src/world/earth.ts` | 48 | Earth's maps and material: season blend, relief, sea glint, night lights, clouds |
| `src/world/clouds.ts` | 95 | Earth's clouds in TSL: the cover, its shadow, the winds and the storms |
| `src/world/cloudmath.ts` | 48 | The clouds' two fields and their cross-fade; the storms' places, lives and turns |
| `src/world/air.ts` | 128 | Earth's air in TSL: the ray march, the limb shell, the air on Earth's material, and the Sun's light along a sight line |
| `src/world/airtables.ts` | 128 | Earth's air as numbers: constants, the transmittance and multiple-scatter tables |
| `src/world/sun.ts` | 114 | The Sun: the disc in the scene and the flare pass over the frame |
| `src/world/sunmath.ts` | 32 | The Sun's size, glare and gain by distance; its light past the world, strip by strip |
| `maps/` | 1.8 MB | Earth's maps, 4096 × 2048 WebP (`CREDITS.md`) |
| `src/ui/bar.ts` | 125 | The bar, the keys, the camera's and the card's Dev rows |
| `src/ui/glyphs.ts` | 32 | The tray icons |
| `src/ui/info.ts` | 46 | The card, the article and the turn clock from the catalog kit |
| `src/ui/orbit.ts` | 51 | The card's orbit mark: the planets' orbits on a log scale, this body's lit |
| `src/facts.ts` | 34 | What the card and the article say: Earth, Saturn, the Moon |
| `src/articles.ts` | 6 | The article texts; empty until step 9 |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Scene | Screen | Earth: `MeshPhysicalNodeMaterial`; Saturn: `MeshStandardNodeMaterial`, a TSL grid | One globe in the Sun's directional light |
| Air shell | Screen, over Earth | `MeshBasicNodeMaterial`, a TSL ray march, 20 samples | A shell 100 km high, in the globe's own space; draws only the rays that miss the ground (the limb); premultiplied blend |
| Sun disc | Screen | `MeshBasicNodeMaterial`, a billboard 1500 radii out, depth tested | The Sun at its true size, never under 1.5 px; the world hides it; tinted by the air |
| Flare | Screen, last | A full-frame TSL pass, screen blend | Star Chart's lens: glow, orb, streak and ring ghosts round the Sun |

Earth's material:

| Part | Source | Does |
|---|---|---|
| Colour | `earth-jan.webp`, `earth-jul.webp` | Blended by the season: 0 in mid-January, 1 in mid-July, by today's date |
| Relief | `earth-relief.webp`, grey | A bump map; mountains shade the light at the terminator |
| Sea | `earth-relief.webp`, alpha (0 is sea) | Sea roughness 0.25 (Glint), land 0.95; water's IOR 1.333 |
| Night lights | `earth-night.webp` | Warm sodium light past the terminator, on the geometric normal; clouds hide up to 72 % |
| Clouds | Noise, `clouds.ts` | A cloud's reflectance R; the ground shows through at 1 - R, down and up. Each cloud's shadow falls 6 km below it, away from the Sun. Under clouds: no glint, no relief, roughness 1 |
| Sunlight | The transmittance table | The Sun's light crosses the air down to the ground: it reddens and dims toward the terminator. Scales the colour and the glint. Cloud tops take it 6 km up |
| Air | `outputNode`, the same ray march | The view crosses the air up: colour times the transmittance per channel, plus the air's light. Cloud tops take about 40 % of the haze |

The air follows Hillaire (2020). Rayleigh, Mie (g 0.8) and ozone, with Hillaire's constants; Earth's shadow softened over the Sun's disc. Two tables build on the CPU at start (about 0.3 s): transmittance, 256 × 64, on Bruneton's (2017) mapping; multiple scatter, 32 × 32, ground albedo 0.3. Both upload as half floats, so they filter on both backends. Each march step integrates exactly over its length.

The Sun (Tom, 2026-12-06: a nice flare, as Star Chart's, commensurate with the distance) stands in the scene at its true size: 0.27° across from Earth, 0.028° from Saturn. Its glare falls with the world's distance as d^-0.6 (0.05 frame heights from Earth), the flare's gain as d^-0.5. The world hides the disc by depth. The flare takes the light that passes the world: 24 strips across the disc, each at its own height, each through Earth's air from the transmittance table. So the Sun dims and reddens as it sets behind the limb, more the closer the eye. Star Chart's numbers are display values; the pass decodes them before three encodes the output. The flare fades out a quarter frame past the edge.

The clouds (Tom, 2026-12-06: clouds next) come from noise, with no map. Two fields of domain-warped fractal noise cross-fade: each lives 3 days, and one is at full weight while the other changes seed, so the clouds change without limit. The two weights divide by their root sum of squares, so the cover's spread holds through the fade. Latitude sets the mean cover: the rain belt near the equator (it follows the Sun, 3° S in January to 8° N in July), the dry subtropics, the storm tracks near 55°; land in the subtropics clears further (the deserts). Winds carry each field through its life: east in the middle latitudes, west in the trades. Six storms twist the coarse octaves only: tropical ones small and tight, the others wide. Each lives 6 days, grows and dies away, and turns counterclockwise in the north. Noise past the threshold is optical depth τ; a slab reflects R = τ(1 - g) / (2 + τ(1 - g)), g 0.85. The clouds follow Earth's own time from today's date, so they move only when the world turns fast.

The card, the article and the clock are DOM over the stage.

### Uniforms

| Uniform | Set by |
|---|---|
| Earth `season` | Today's date, or the Dev Season row |
| Earth `glint`, `relief` | The Dev rows |
| Clouds `amount` | The Dev Clouds row |
| Clouds: the fields' seeds, days and weights; the storms' centres, turns and radii | Each frame on Earth, from Earth's time (`cloudmath.ts`) |
| Air `strength` | 3 (the Sun's light) times the Dev Air row |
| Sun `src`, `glare`, `gain`, `light`, `tint` | Each frame, from the camera, the world's distance and the air |

## Sound

None. Muted by default; no layers until Tom names them.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail()`: max 2, budget 2.6e6 |
| Slow-frame step | `detail()`, one rung |
| Idle | The loop and three's frame clock stop 60 s after the last input, after a 2 s ease; hidden, at once. The turn clock holds drift frames while it shows |
| Reduced motion | No turn, no sway; the world stands still; T shows no clock; the zoom jumps; a visit opens on the full view |
| Start-up | The renderer starts (20 s deadline on drawn frames), the scene compiles; shell default load line. Earth's maps load beside the renderer start; without them Earth stays grey. 400 ms after the intro the view glides in from ×32 |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.planetarium.world` | The picked world |
| `stimming.planetarium.rate` | The turn speed |
| `stimming.planetarium.cardStyle` | The Dev card style |
| `stimming.planetarium.season`, `.glint`, `.air`, `.clouds`, `.relief` | The Dev Earth rows |
| `stimming.planetarium.views` | The Dev Views row |
| `stimming.planetarium.sun` | The Dev Flare row |
| `stimming.planetarium.zoomWeight`, `.long*`, `.wide*`, `.blade` | The Dev camera rows |
| `stimming.quality` | The shell's Quality pick, site-wide |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.186.1 | Library | MIT | `CREDITS.md` |
| NASA planetary fact sheets | Data: radii, masses, distances, tilts, days | Public domain | Not yet |
| IAU Minor Planet Center (March 2025) | Data: Saturn's moon count | Published result | Not yet |
| Wikipedia | Each body's source link in the article | A link only; no text is copied | The article's source line |
| Mankovich and others (2019), Saturn's rotation from ring seismology | Data: Saturn's day | Published result | Not yet |
| Blue Marble: Next Generation, January and July 2004 (Reto Stöckli, NASA Earth Observatory) | Map: Earth's colour, the sea mask | Public domain (NASA) | `CREDITS.md`, credits page |
| Black Marble 2016 (NASA Earth Observatory, Suomi NPP VIIRS) | Map: Earth's night lights | Public domain (NASA) | `CREDITS.md`, credits page |
| Topography (Jesse Allen, NASA Earth Observatory; GEBCO data) | Map: Earth's relief | Public domain (NASA) | `CREDITS.md`, credits page |
| Hillaire (2020), A scalable and production ready sky and atmosphere rendering technique; Bruneton (2017), precomputed atmospheric scattering | Method: the air's tables, constants and march | Published method; no code copied | Not needed |
| Star Chart's lens flare; `shared/flare.js`, after Buoy Business | Code: the flare's glow, orb, streak and ghosts, ported to TSL in `sun.ts` | This repo | Not needed |

## Tests and QA

- `tests/planetarium-turn.test.mjs`: the turn rule.
- `tests/planetarium-card.test.mjs`: the kit's ratio, compare mark and time words; the orbit scale; the card rows.
- `tests/planetarium-zoom.test.mjs`: stop weights, pull back, the orbit's scale and words, followers, glide, the swing's blade, lens distance.
- `tests/planetarium-air.test.mjs`: transmittance against the optical depths, the table's mapping, the multiple-scatter table.
- `tests/planetarium-sun.test.mjs`: the Sun's size by distance, glare and gain, its light past the limb strip by strip.
- `tests/planetarium-clouds.test.mjs`: the two fields' weights and seeds; the storms' centres, lives and turns.
- `npm run build`, `npm run check`; the pane at `/planetarium/`, `?gl`, `?gpu`; 1280 px, 375 x 812, 812 x 375.

## Known issues

- The favicon is the shell's S until Tom runs `tools/favicons.mjs` for the Limb icon. Until then the shell's probe for `shared/favicons/planetarium.png` logs a 404.
- The menu icon is Limb (`shared/menu/icons/planetarium.js`), from the Star Chart icon round. The spike copy stays in `icons/spike/starchart-1/limb.js` while that round runs.
- On a phone, the card's rows cross the centred globe (Star Chart's phone placement).
- On a phone, the glide in runs under the shell's mobile notice, as Star Chart's (`stimming-g1jb`).
- On the full view the eye sees Saturn's rings from the north; the Sun lights their south face. Step 7 decides.
- With no tone map yet, the sea glint's core clips to white.
- Close in, below about 2,000 km, the 4096 px maps go soft (about 10 km a texel).
- The four maps take about 180 MB of GPU memory with their mipmaps.
- Earth's season blends the colour only; the tilt toward the Sun stays fixed.
- The clouds cost 6 fractal noise calls a pixel on Earth (4 for the cloud, 2 for its shadow). Not yet measured on a slow GPU.
- The clouds have no relief of their own; they are a layer on the ground, so they show no parallax close in.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-f492` |
| Plans | `docs/plans/planetarium.md`, `docs/plans/outthere.md` |
| Version | None |
