# Planetarium (`planetarium/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Planetarium |
| Motto | Every world keeps its own hours. |
| Shelf | Lab, Slate |
| Stage | Alpha |
| Series | Out there (Tom, 2026-12-06); its All Toys tab shows it with no password |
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
- The card, article, zoom rail and turn clock come from `shared/catalog/` (bean `stimming-2gks`). The card and the article are Star Chart's (bean `stimming-0gb2`; Tom, 2026-12-06: "Good, commit"): the orbit mark on top (72 px on the card, 88 in the article, its distance as its label for screen readers), the name with its symbol before it (the eight planets, the Moon and Pluto, drawn as SVG lines in the name's colour: `ui/symbols.ts`; Tom, 2026-12-06), the type and place ("Hot Jupiter / round TrES-2"), the ⊕ size chart under them with the radius row left out, the readouts; the article in Star Chart's order. The renderer, weather, tray glyphs and orbit mark stay in the toy.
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
| Actions | `world` (tray, W opens, W closes): the world tray, one ribbon in groups; its word names the world with its glyph; on a moon it names and marks the moon's world. `moons` (tray, M opens, M closes): the world and its moons, one ribbon; shows only on a world with moons and on its moons (Earth). Its word reads Moons with a crescent on the world, and the moon's name with its glyph on a moon (Tom, 2026-12-06, his pick: 'Moon word + ribbon'). Each other world with moons has its own ribbon, `moons_<world>` (Saturn), with no key of its own: a tray fixes its tiles when the bar is built. M opens the shown world's ribbon. `filter` (tray, F opens, F closes): Off or one wavelength band, apart from the camera and in front of it, on its own ribbon in groups (Ultraviolet, Visible, Narrow, Infrared, Composite): a single band shown grey (Clear, UV 350 nm, Violet 410 nm, Blue 450 nm, Green 550 nm, Sodium D 589 nm, Orange 615 nm, Red 650 nm, H-alpha 656 nm, Methane 619, 727 and 889 nm, Near IR 750 to 1000 nm), or a composite in false colour (Colour infrared, Methane composite, Hubble palette, Enhanced colour, UV false colour). Its word reads Filter when off, else the band's short name, its icon in the band's colour. Not stored (Tom, 2026-12-07: 'we want the filters as a control', his pick: 'Filter word + ribbon'). `turn` (T): Real time, ×5, ×10, ×25, ×100; every visit starts at real time, and the pick is not stored (Tom, 2026-12-07: 'WE START AT REAL TIME'); each press shows the turn clock for 12 s. The clock names the picked speed at once and holds it while the globe eases into it (Tom, 2026-12-07: 'Yes, fix the clock'). Its word keeps the widest speed's width, so the bar holds still under the pointer (Tom, 2026-12-07: 'we have flashes and weirdness when toggling the rotation speed'). `info` (I): the card; again, the article |
| Slider | None |
| How to play | W, [ and ], M, T, L, scroll, drag, I |
| Settings | Quality. Probe Cameras (Tom, 2026-12-07: the row's name): Off or a space probe's camera over the final image (21, in time order: Explorer 6, Luna 3, TIROS-1, Ranger, Lunar Orbiter, Mariner 4, ATS-3, Zond 7, Apollo Hasselblad, Mariner 10, Pioneer IPP, Viking Orbiter, Voyager ISS, Vega TVS, Galileo SSI, NEAR MSI, MGS MOC, Cassini ISS, New Horizons LORRI, DSCOVR EPIC, JunoCam). The Camera starts Off on every visit and is not stored (Tom, 2026-12-07). Lens: the plain orbit's lens, 50 mm (the default), 200 mm or 1500 mm (Voyager's narrow-angle camera); a longer lens stands farther out at the same size, so the globe looks flatter; stored (Tom, 2026-12-07: 'a longer lens for orbit'). Card backdrop: Off (the default) or Dim + blur, a dim and an 8 px blur over the stage under the card and the article (`shared/catalog/veil.ts`); stored (Tom, 2026-12-07) |
| Dev (`?dev`) | Turn: Globe (Turns, Held: the globe stands still while its clock, clouds and winds run on; not stored). Zoom: Zoom weight. Long lens: Phase angle, Lens, Size, Across, Up, Blade. Wide: Phase angle, Lens, Size, Across, Up, Sink. Earth: Season (Today, January, July), Glint, Air, Clouds, Aurora, Lightning, Relief. Moon: Relief. Zoom: Views (Orbit, Crest). Sun: Flare. Card: Card style, Card (plays the card now). Cameras: one row per world, Free or a cut. Post: Depth of field, Colour split, Halation, Lens dirt, Grain. Probe camera (`shared/probecam.ts`): Camera (the same pick as Settings). Every row is a value of the look, not a scale: picking a camera fills the rows with its preset, and each camera keeps its own edits (in `probe.presets`). Four groups: Probe camera (Mix, Frame, Frame rate, Animate, Exposure, Lines, Bits, Gain, Colour, the colour frames' slips, Shading, Warp, Noise, Hum and its colours, Ghost, Ghost fade, Marks, Grid dots, Pixel shape, Blur, Halo, Colour lag, Amp glow, Round mask, Export), Probe tone (Gamma, Range, Contrast, Black, White, Saturation, Tint), Probe film and scan (grain, grain colour, line gain, line colour, streaks, jitter, raster, square pixels, bands, strips, seams, water stains, dust, edge data, spin-scan bend and wobble), Probe faults (Lost lines, Bit errors, Hits, Hot pixels, Smear, Edge tail, Blocks; lost lines, bit errors and hits start at 0). JSON copies and saves `probe-<id>.json`. Probe filter: Filter (the same pick as the bar's Filter; each band keeps its own edits, in `probe.bands`; only rows moved off the preset are stored, and a pick stores nothing), Red from R, G and B, Green from R, G and B, Blue from R, G and B, Gain and Curve per channel, Saturation, Tint, Disc, Disc glow, Space, Halo, Halo reach, Flat, Invert (the disc rows: the scene's depth parts the globes from space). All rows but Card, Cameras and the Camera and Filter picks persist |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet (step 8) |
| Drag | Orbits the eye round the world; the Sun stays put, so the eye can go round to the night side. Half a turn per stage height, slower close in so the ground keeps up with the hand. The eye stays within 83° of the orbit plane, 63° at the nearest zoom. Crest views: the height stays near the stop's eye, ±20° wide, ±11° at the long lens. Released, the view stays where it is left |
| Wheel, pinch | Zoom, the wheel inverted as Star Chart's: in to about 700 km above the ground, out to ×32. Crest views: the full view and wide hold a push (sticky stops); near a stop a magnet pulls to it |
| Rail | A click springs to that zoom and brings back the stop's own eye |
| Keys | W opens the world tray; [ and ] step worlds (from a moon, from its world); M opens the Moons tray; F opens the Filter tray; T steps the turn speed; H, or a long press on Turn, locks or frees the turn: the globe stands still, its clock, clouds and winds run on, and Turn shows filled (Tom, 2026-12-07: 'long press the rotation button to lock rotation'); L goes back to the full view (crest views: steps full, wide, long lens and brings back the stop's own eye); - and = zoom out and in; I shows the card, then the article; C steps the shown world's camera cuts, then Free; Escape shuts the article |
| Tilt | Nothing |

## Camera

Two views, picked by Dev › Zoom › Views (Tom, 2026-12-06: plain controls for now; each world gets its own crest views later).

- Orbit (default): the full view's eye and the player's Lens, nearer or farther. z 2 is the full view; below it the eye closes in, ×1.28 a step, to ×1.64 at z 0, where the disc spans 1.08 of the open stage, 20 % over the whole disc (Tom, 2026-12-07: 'make max zoom go 20% closer'; it was ×13.9, then ×10.4, then ×1.36); past it the view pulls back to ×32. One follower pair with a 0.12 s time constant, no stops. The rail reads `near ×N` or `full ×N` and hides the stop notches.
- Crest: Star Chart's zoom, ported: two critically damped followers, sticky stops, magnets, the rail, as below.

| Stop | z | Framing (Dev rows) |
|---|---|---|
| Long lens | 0 | Phase 160°, lens 9°, size 1.8 (Tom, 2026-12-07: 20 % closer; it was 1.5), across 0.8, up −0.75; the equator plane opens by the blade, 4° |
| Wide | 1 | Phase 115°, lens 16°, size 0.95, across 0.45, up −0.35, sink 0.55 |
| Full | 2 | Phase 60°, lens 27° (50 mm on a 35 mm frame; Tom, 2026-12-07); the world's box fills 66 % of the open stage |
| Pull back | 2 to 6 | The full view, ×1 to ×32 |

- Swing: between stops the eye swings round the world, away from the Sun, to the stop's phase angle. It sinks toward the equator plane on the full view's side, so Saturn's ring face does not flip.
- Sizes and lenses blend on a log scale. A view offset places the world's centre.
- Sway: a slow two-sine drift, full at the long lens, half at wide, none on the full view. Off under reduced motion.
- Glide in: each visit opens at ×32 and glides in over 6.5 s on an S-curve, 400 ms after the intro. It lands on the most zoomed-in stop for now, z 0 (Tom, 2026-12-06: 'default max zoom in for planetarium for now -- adjust on the bar'): near ×1.6 in the plain orbit, the long lens in the crest views. The rail's mark stands at its left end. Reduced motion starts there at once. The card plays only on the full view, so it does not play at start-up.
- First light (`src/view/firstlight.ts`; Tom, 2026-12-06): a world with an entry in `FIRST` glides in through the probe camera and band that first imaged it, holds 1.5 s after the glide, then dissolves into the live view over 2.5 s; the player's own camera and filter come back after. Reduced motion holds 3 s, then dissolves. A world change or a new setting ends it. Venus: Mariner 10 in UV 350 nm.
- First light shows each camera's own preset, never the Dev edits stored for it (Tom, 2026-12-07: stored edits gave flashes and a blocky zoom).
- Posed First light (Tom, 2026-12-07: 'the actual 3d planet on the same posish as the photo'): a world with a `pose` shows its live globe as the photo framed it, never a photo. The pose sets the eye's azimuth, elevation and roll and the longitude that faces the eye; the globe stands still for the photo. The glide takes the world's own time. The camera stands far out with a 0.2° lens, about 750 radii at the hold, so the globe grows with no bulge (Tom: 'realistic sizes here and camera behaviour'). The picture holds 1.5 s, then dissolves over 4 s at the same pose. Over 8 s the eye then turns back to the full view and the roll to level, while the lens opens to the player's; the globe turns with the eye, so its face holds still and only the light moves. A drag frees the eye. Jupiter: Voyager 1, 9 January 1979 (PIA01509), Voyager ISS at its 18 fps, azimuth −86° (a 26° phase, the Sun to the right), elevation 3°, roll −13°, longitude 131°, a 10 s glide. Earth: Apollo 17's Blue Marble, 7 December 1972 (AS17-148-22727), the Sun behind the eye, azimuth −60°, elevation −24°, longitude 220°, a 21° lens (the crew stood about 5.5 radii out), a 10 s glide; the Apollo Hasselblad on Ektachrome (Tom, 2026-12-07: 'Yes, build it'): deep navy seas, hard blacks, a cool print, visible grain.
- World switch (Tom, 2026-12-07: 'just like with star chart -- there is a fade to black'): a pick, moons included, fades the canvas to black over 0.4 s; at black the world swaps, the camera and filter turn off (Tom: 'always be disabled when switching objects -- unless an object filter has an intro'), the eye goes back far out and square, and the boot's glide and First light run; the canvas comes back over 1.1 s. A pick during the dip reverses it from where it stands. Reduced motion swaps at once. A resize draws the frame again at once, so the cleared canvas does not flash. The toy's Sun stays in the orbit plane, so the eye looks from 24° south to centre the southern view.
- Probe cut (Tom, 2026-12-07: 'JSUT THE PROBE CUTS IS OK'): a cut with `probe` holds the world's posed First light with no timer: home zoom, the pose, the 0.2° lens, the intro's probe camera and band. It uses the intro's photo, never another. C or Dev › Cameras takes it. Leaving it brings back the zoom, the turn, and the player's camera and filter; taken during the intro, it leaves where the intro ends. Only a world with a posed `FIRST` entry takes one. Jupiter: Voyager 1. Earth: Apollo 17. Each stands first in its world's cuts.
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
| `src/main.ts` | 414 | Boot: the view, the globes, the Earth and Moon system, the rig, the rail, the loop, the bar's handlers, the card and the clock |
| `src/setup.ts` | 23 | The stage, the canvas, storage, the intro and its end |
| `src/state.ts` | 15 | The picked world and turn speed |
| `src/backend.ts` | 28 | WebGPU or WebGL2, and the start deadline |
| `src/turn.ts` | 34 | The turn rule: true rate, sped up per body |
| `src/loop.ts` | 59 | The frame loop; a hold keeps drift frames while the clock shows |
| `src/qa.ts` | 6 | `window.__planetarium` |
| `src/sound.ts` | 152 | The space rumble from Star Chart: the rendered loop, the echo hall, the idle cut |
| `src/view/view.ts` | 97 | Renderer, scene, the Sun's light; places the camera from a pose |
| `src/view/post.ts` | 230 | The final pass: the scene, depth of field on a moon, three's output step, then Star Chart's colour split, halation, lens dirt and film grain |
| `src/view/glow.ts` | 99 | Star Chart's bloom chain in TSL: five half-size levels down, a tent back up; it runs only while Halation is above 0 |
| `src/view/dof.ts` | 96 | Depth of field on a moon: each pixel's blur from depth, then a 48-tap disc gather; it runs only while the moon's world is in frame |
| `src/view/zoom.ts` | 88 | The zoom's maths: stop weights, pull back, the orbit's scale, followers, glide, swing, lens distance |
| `src/view/rig.ts` | 253 | The camera rig: the plain orbit and zoom, or the crest views' stops, swing and sway; glide in |
| `src/view/input.ts` | 66 | Drag, wheel and pinch on the stage |
| `src/view/cuts.ts` | 183 | Camera cuts: each world's fixed shots and where they place the eye; on a locked moon, the spot a cut turns to noon; a probe cut holds the world's posed First light |
| `src/world/bodies.ts` | 88 | The worlds' sizes, shapes, tilts, days, distances and axes; each world's moons |
| `src/world/globe.ts` | 31 | A world's globe: shape, tilt, turn; the grey test globe until it has a surface |
| `src/world/earth.ts` | 59 | Earth's maps and material: season blend, relief, sea glint, night lights, clouds, lightning |
| `src/world/clouds.ts` | 38 | Earth's clouds from the carried cloud field: reflectance, thickness, the shadow's step on the map |
| `src/world/earthflow.ts` | 202 | Earth's winds carry the cloud field: the wind profile, the fluid, MacCormack advection, thinning and regrowth, the lightning's cell map |
| `src/world/hurricanes.ts` | 130 | Earth's hurricanes: three storms' tracks and lives, their wind, and their cloud: core, eye, spiral bands |
| `src/world/moon.ts` | 27 | The Moon's maps and material: LROC colour, LOLA normal map, Lommel-Seeliger dust |
| `src/world/mercury.ts` | 31 | Mercury's maps and material: MDIS colour, toned; DEM normal map; Lommel-Seeliger dust |
| `src/world/mars.ts` | 76 | Mars's maps and material: Viking colour, MOLA normal map, half Lommel-Seeliger dust, the residual ice caps, three local dust storms |
| `src/world/system.ts` | 35 | Earth and the Moon as one system: the Moon's phase today, its orbit, both bodies' places and sizes |
| `src/world/air.ts` | 128 | Earth's air in TSL: the ray march, the limb shell, the air on Earth's material, and the Sun's light along a sight line |
| `src/world/storms.ts` | 69 | Earth's thunderstorms in TSL: storm cells on the carried thick cloud, systems that wax and wane, flash bursts, the glow |
| `src/world/aurora.ts` | 171 | Earth's aurora in TSL: the ovals round the magnetic poles, curtains, rays, emission by height, the ray march; the curtains' noise baked into a strip per hemisphere |
| `src/world/airshell.ts` | 88 | Thin air on the other worlds in TSL: one scatter, Rayleigh and Mie, marched along each sight line, in the planet's shadow |
| `src/world/airlooks.ts` | 74 | The other worlds' air as numbers: depths, scale heights, the haze's colour and lean; the Sun's airmass; the phases |
| `src/world/airtables.ts` | 128 | Earth's air as numbers: constants, the transmittance and multiple-scatter tables |
| `src/world/sun.ts` | 134 | The Sun, or a far world's star: the disc in the scene and the flare pass over the frame |
| `src/world/star/surface.ts` | 245 | A far world's star up close, in TSL: Star Chart's face on an exact sphere; granules, network, swirls, filaments, plage, faculae, spots; past the limb the corona, the chromosphere and its spicules; the star's turn |
| `src/world/star/noise.ts` | 50 | Star Chart's noise in TSL: hash, value noise, fbm, cells |
| `src/world/star/rows.ts` | 92 | One row per host star from Star Chart's rows; its spin and tilt; the active regions |
| `src/world/star/rim.ts` | 39 | A far star's rim as numbers: the billboard's reach past the limb, the chromosphere's H-alpha colour |
| `src/world/star/planck.ts` | 54 | The Planck ramp: the colour at each brightness temperature; the ramp texture's rows |
| `src/world/star/tone.ts` | 21 | Star Chart's Sun ramp as light: the face's tones |
| `src/world/sunmath.ts` | 32 | The Sun's size, glare and gain by distance; its light past the world, strip by strip |
| `src/world/saturn.ts` | 141 | Saturn's clouds: the band map painted through the flow maps, the polar vortices, the material |
| `src/world/bands.ts` | 81 | Saturn's bands as numbers: winds and colours by latitude, the profile |
| `src/world/flow.ts` | 284 | A giant's fluid in TSL: a stable fluid on a longitude-latitude grid, the flow maps; Saturn's hexagon; hooks for vortices that spin and calm the jets |
| `src/world/jupiter.ts` | 153 | Jupiter's clouds: the Cassini map carried by the jets and the fluid, the ovals' swirl and calm, the paint pass, the material |
| `src/world/jupiterbands.ts` | 135 | Jupiter's bands as numbers: winds and colours by latitude, the profile; the 18 ovals read off the map |
| `src/world/rings.ts` | 137 | Saturn's rings in TSL: a lit slab, the planet's shadow, glitter; the Keeler gap's edge waves; the rings' shadow on the clouds |
| `src/world/daphnis.ts` | 44 | Daphnis, the moonlet in the Keeler gap, and its place on the ring |
| `src/world/ringdata.ts` | 95 | Saturn's rings as numbers: optical depth, colour and dust by radius |
| `src/world/ringfield.ts` | 176 | The A ring's ice blocks round the eye, for the cut inside the ring |
| `src/world/ringfloor.ts` | 54 | The ring layer past the blocks: a lit slab floor out to the horizon, for the cut over the ring |
| `src/world/ringwisps.ts` | 103 | Wisps of fine ice dust in the ring layer: a baked noise volume, marched per pixel |
| `src/world/ringglint.ts` | 45 | The ring blocks' material in TSL: rough ice with frost facets that glint; Saturn's light |
| `src/world/satellites.ts` | 57 | Moons shown as points: Saturn's seven, Mars's two and Jupiter's four, their orbits, sizes and periods; the place on the orbit |
| `src/world/moons.ts` | 80 | Moon sub-views past the Moon: the orbit from the world's point record, the places with the focus at the origin, the lock, the card's orbit mark, the ride frame, the clock's step to a spot's noon |
| `src/world/moonview.ts` | 66 | A world's moon system in the scene: places, sizes, the lock; the world turns on in a moon's sky; the eye rides the orbit; the clock step that brings a spot to noon; the moons that open with their world lit |
| `src/world/titan.ts` | 69 | Titan's haze: orange, Minnaert's limb, faint bands; in the near infrared, Cassini's 938 nm map through the haze and the Sun's glint on the northern seas |
| `src/world/phobos.ts` | 159 | Phobos's lumpy shape with its craters, cut on the CPU; small craters and grooves as a shader bump; dark dust, Lommel-Seeliger |
| `src/world/io.ts` | 182 | Io's ground: the USGS colour mosaic, tinted toward Galileo's true colour; Minnaert's law. Night lava glow. Pele's and Prometheus's plumes, ray-marched, with Rayleigh scatter |
| `src/world/venus.ts` | 116 | Venus's cloud deck in TSL: the profile, the dark Y, streaks on two cross-faded phases, the polar hoods; in the near infrared, the ground's glow through the night side |
| `src/world/icegiant.ts` | 67 | An ice giant's clouds in TSL: a profile, faint streaks on its winds, two cross-faded phases |
| `src/world/uranus.ts` | 10 | Uranus's clouds: the ice giant shader with Uranus's profile |
| `src/world/uranusbands.ts` | 75 | Uranus's bands as numbers: winds and colours by latitude, the profile |
| `src/world/neptune.ts` | 102 | Neptune's clouds: the ice giant shader with Neptune's profile; bright clouds on the winds, Hubble's clouds, the dark spot |
| `src/world/neptunebands.ts` | 109 | Neptune as numbers: winds, colours and cloud bands by latitude, the carrier bands, the dark spot |
| `src/world/pluto.ts` | 31 | Pluto's surface: the New Horizons mosaic, grey, tinted in code; half Lommel-Seeliger |
| `src/world/venusclouds.ts` | 73 | Venus's cloud tops as numbers: winds, drift and colours by latitude; the Y's shape |
| `src/world/stars.ts` | 84 | The far worlds' stars; a black body's colour from Planck's law and the CIE 1931 observer, with the Sun's light as white |
| `src/world/farmath.ts` | 29 | A locked world's heat as numbers: the hottest point, the heat at a point, the wide star's penumbra, the heat colour table |
| `src/world/locked.ts` | 116 | A hot world locked face to its star, in TSL: its own heat's glow, its star's light, the winds' grain, a tidal egg |
| `src/world/far.ts` | 52 | The far worlds: each one's star, heat, albedo and shape; their materials and outflows |
| `src/world/outflow.ts` | 55 | WASP-12b's outflow, in TSL: a faint stream of gas toward its star, leading the orbit |
| `maps/` | 10.0 MB | Earth's, the Moon's, Mercury's and Mars's maps, 4096 × 2048 WebP; Earth's clouds 2048 × 1024; Jupiter's 3600 × 1800; Titan's 2048 × 1024; Io's 2048 × 1024; Venus's heights 2048 × 1024; Neptune's clouds 720 × 360; Pluto's 2048 × 1024 grey (`CREDITS.md`) |
| `src/ui/bar.ts` | 360 | The bar, the Moons and Filter trays, the keys, the camera's, the cuts' and the card's Dev rows |
| `src/ui/glyphs.ts` | 65 | The tray icons |
| `src/ui/info.ts` | 67 | The card, the article and the turn clock from the catalog kit |
| `src/ui/symbols.ts` | 54 | The card's planetary symbols: ten line drawings on a 24 unit square |
| `src/ui/orbit.ts` | 51 | The orbit mark on the card and the article: the planets' orbits on a log scale, this body's lit |
| `src/ui/farorbit.ts` | 36 | A far world's orbit mark: its star at true scale, its one orbit |
| `src/ui/points.ts` | 117 | Moons as lit dots with small names over the stage, on the pull back only |
| `src/facts.ts` | 144 | What the card and the article say: Earth, Jupiter, Saturn, Uranus, Neptune, Pluto, the Moon |
| `src/articles.ts` | 102 | The article texts: words, two fun facts and other names per body |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Saturn fluid | Half-float targets, 512 x 256; steps of 1800 true s, the shown eddies blended one step behind, on Saturn only | `flow.ts`: curl, velocity, divergence, 16 Jacobi steps, gradient, two flow maps | Saturn's eddies on its jets; the flow maps carry each texel's start point |
| Saturn bands | Two 2048 x 1024 half-float targets, ping-pong | `saturn.ts`: the paint pass | The band map: latitude shift, brightness, tint, the polar vortices |
| Jupiter fluid | Half-float targets, 512 x 256; steps of at least 1800 true s, on Jupiter only | `flow.ts` with Jupiter's winds and the ovals' swirl and calm | Jupiter's eddies and spinning ovals; the flow maps, and the last step's map for the blend |
| Jupiter clouds | Two 2048 x 1024 half-float targets, ping-pong; every frame | `jupiter.ts`: the paint pass | Where each texel's cloud came from, for two copies of the map: the jets' turn by age plus the fluid's displacement, blended between steps |
| Earth fluid | Half-float targets, 512 x 256; steps of 1800 true s, on Earth only | `flow.ts` with Earth's winds; no vorticity confinement | Earth's trade winds, westerlies, polar easterlies and weather eddies |
| Earth clouds | Two 2048 x 1024 half-float targets, ping-pong, and one for the forward step; each fluid step | `earthflow.ts`: forward, then back and correct | The cloud field carried by the fluid and the hurricanes' wind; carried clouds thin, NASA's grow back in patches, hurricanes feed their own |
| Lightning cells | 120 x 60 half float, nearest; each fluid step | `earthflow.ts`: the cell pass | Each 3° cell's mean cloud, and its region's about 22° across |
| Rings | Screen, after the planet | `rings.ts`: `MeshBasicNodeMaterial`, a 720-segment annulus, premultiplied, no depth write | Saturn's rings: the slab's light, the planet's shadow, glitter |
| Scene | Screen | Earth: `MeshPhysicalNodeMaterial`; the Moon: `MeshStandardNodeMaterial`, Lommel-Seeliger; Mercury: `MeshStandardNodeMaterial`, the MESSENGER map, Lommel-Seeliger; Mars: `MeshStandardNodeMaterial`, the Viking map, half Lommel-Seeliger; Saturn: `MeshStandardNodeMaterial`, the band map; Jupiter: `MeshStandardNodeMaterial`, the Cassini map read through the paint map, two copies cross-faded; Venus: `MeshStandardNodeMaterial`, the cloud profile and noise; Uranus: `MeshStandardNodeMaterial`, the profile and its streaks, no targets; Neptune: `MeshStandardNodeMaterial`, the profile, its streaks and Hubble's clouds; Pluto: `MeshStandardNodeMaterial`, the New Horizons mosaic, tinted, half Lommel-Seeliger; a far world: `MeshStandardNodeMaterial`, an output node | The picked world and its moons, or its world, in the Sun's directional light; a far world's output node gives its own glow and its star's light |
| Air shell | Screen, over Earth | `MeshBasicNodeMaterial`, a TSL ray march, 20 samples | A shell 100 km high, in the globe's own space; draws only the rays that miss the ground (the limb); premultiplied blend |
| Thin air | Screen, over a world with a row in `AIR_LOOKS` | `airshell.ts`: `MeshBasicNodeMaterial`, a TSL ray march, 24 samples | A shell over the drawn globe, in the globe's own space, so it takes the world's flattening; Rayleigh and Mie, one scatter, the Sun's light through the air above each step, cut by the planet's shadow; premultiplied blend |
| Aurora shell | Screen, over the air | `MeshBasicNodeMaterial`, a TSL ray march, 56 samples, additive | A shell 95 to 330 km high, in the globe's own space; five probes skip rays far from the ovals or in daylight; each step reads the curtains' noise from two 8192 × 1 strips (fold, rays, base), drawn once a render before the shell |
| Sun disc | Screen | `MeshBasicNodeMaterial`, a billboard 1500 radii out, depth tested | The Sun at its true size, never under 1.5 px; the world hides it; tinted by the air. A far world's star at its true size: `star/surface.ts`, Star Chart's face in TSL, additive, a ray to the sphere per pixel, the Planck ramp; the billboard reaches past the limb to the corona's end |
| Flare | Screen, last | A full-frame TSL pass, screen blend | Star Chart's lens: glow, orb, streak and ring ghosts round the Sun |
| Depth of field | Two full-size half-float targets; only on a moon with its world in frame | `dof.ts`: each pixel's blur from depth into alpha, then a 48-tap golden-angle gather | The moon sharp, its world behind soft; light over 0.7 weighs up to 5 times, for round bokeh |
| Glow | Nine half-float targets, half size and down; only while Halation is above 0 | `glow.ts`: a 13-tap downsample with a soft knee, then a 9-tap tent up | Star Chart's bloom chain on the scene's pass: threshold 0.954, knee 0.5, cap 6, falloff 0.4 |
| Final | Screen, after all; none with every Post row at 0 | `RenderPipeline`: the scene's pass (or the depth of field's), three's output step per colour, then halation, dirt and grain; a dirt map baked once, 512 x 512 | Star Chart's colour split, halation from the glow, lens dirt lit by the Sun, then its film grain in display values |

With a Post row above 0 the passes above draw into the final pass's target, not the screen. That target has half floats and the same samples as three's own frame buffer, so the image matches to the bit (2026-12-06: 0 channels changed on both backends, with the split, the halation and the dirt at 0 too).

Star Chart's house shading comes over one part at a time (Tom, 2026-12-06: 'the exact same default shading options from star chart here as well -- grain etc etc'). The code is a port of `starchart/render.js`'s final pass, marked K. Grain is first: gaussian, σ 0.0162 in display values (Star Chart's 0.018 times 0.9), one CSS pixel a grain, over the whole frame. Box-Muller on a PCG3D hash of the grain and the frame, a new frame 24 times a second. Measured 2026-12-06 on lit pixels: σ 4.17 of 255, kurtosis 3.00, no correlation between neighbours. It holds still while the toy sleeps and under reduced motion. The darks clip its lower half, as in Star Chart. The colour split is second: red reads the frame (uv − 0.5) × 0.0025 farther out, blue 1.4 times as far in, so a bright edge near the frame's edge takes a faint blue fringe outside and cyan inside. Above 1 the row reaches 3 times as far, as Star Chart's. Planetarium has no long lens weight, so Star Chart's extra 0.0015 there stays out. Lens dirt is third: Star Chart's smudges (fbm, wide in red) and fine specks (fbm, in green), baked once. The Sun lights them as exp(−r / 0.12 frame heights) × 0.8 + 0.05, times the flare's gain and light past the world, so the dirt shows only while the flare shows. It adds the flare's tint, warmed, at 0.35 × 0.35 of 1 − exp(−0.8 × light). Above 1 the row reaches 4 times as far, as Star Chart's. Measured 2026-12-06 with the Sun in frame: up to 4 of 255 at 1, up to 44 at 4. Halation is fourth: Star Chart's bloom chain (`glow.ts`) gathers the light above 0.954, and the final pass adds the Sun's halation tint (1, 0.42, 0.12) at 0.45 × (1 − exp(−0.8 × glow)). Star Chart's glow is its hot plus its cool light; here the glow's luminance stands in. Measured 2026-12-06 at Saturn with the Sun in frame, the same on both backends: up to 8 of 255 at 1, over 887 pixels; up to 23 at 3. Next, each for Tom's look: highlight roll-off, vignette, bloom, ACES.

Depth of field is Planetarium's own (Tom, 2026-12-06: 'can we get slight dof // bokeh when hovering aroudn a moon and the main planet is in sight'). It runs only on a moon, and only while a sphere of 2.5 world radii round its world meets the frame. The sharp band ends at the moon's far side, along the view axis. Behind it a pixel blurs by (1 − band / depth) × 3 CSS pixels × the row, so the world takes nearly the full blur. The sky stays sharp, and the world's edge spreads over it. A tap behind the centre blurs no wider than twice the centre, so the world never bleeds over the moon (Gustafsson 2018, one-pass bokeh). Measured 2026-12-06 at Titan on both backends: Saturn soft, Titan's limb unchanged, no GPU errors; with the row at 0 the frame matches to the bit.

Earth's material:

| Part | Source | Does |
|---|---|---|
| Colour | `earth-jan.webp`, `earth-jul.webp` | Blended by the season: 0 in mid-January, 1 in mid-July, by today's date |
| Relief | `earth-relief.webp`, grey | A bump map, 0 at sea level; mountains shade the light at the terminator |
| Sea | `earth-relief.webp`, alpha (0 is sea) | Sea roughness 0.25 (Glint) times a wind noise, 0.45 to 2, in patches about 250 km across, so the glint is mottled; land 0.95; water's IOR 1.333. The mask is water where GEBCO's height is 0 and the July colour is water (blue not under red, red under 110 of 255), at 5400 px, box-averaged to 4096, so coasts blend over a texel. Shallow shelves and lakes are water; sea ice is land |
| Night lights | `earth-night.webp` | Warm sodium light past the terminator, on the geometric normal; clouds hide up to 72 % |
| Clouds | `earth-clouds.webp`, grey, carried by the winds | The carried field holds the clouds' reflectance R; the ground shows through at 1 - R, down and up. Each cloud's shadow falls 6 km below it, away from the Sun. Under clouds: no glint, no relief, roughness 1 |
| Sunlight | The transmittance table | The Sun's light crosses the air down to the ground: it reddens and dims toward the terminator. Scales the colour and the glint. Cloud tops take it 6 km up |
| Lightning | `earth-relief.webp` alpha near 3° a texel; the lightning cell map | Flashes in the night side's clouds: blue-white, emissive; see below |
| Air | `outputNode`, the same ray march | The view crosses the air up: colour times the transmittance per channel, plus the air's light. Cloud tops take about 40 % of the haze |

The air follows Hillaire (2020). Rayleigh, Mie (g 0.8) and ozone, with Hillaire's constants; Earth's shadow softened over the Sun's disc. Two tables build on the CPU at start (about 0.3 s): transmittance, 256 × 64, on Bruneton's (2017) mapping; multiple scatter, 32 × 32, ground albedo 0.3. Both upload as half floats, so they filter on both backends. Each march step integrates exactly over its length.

The Sun (Tom, 2026-12-06: a nice flare, as Star Chart's, commensurate with the distance) stands in the scene at its true size: 0.27° across from Earth, 0.028° from Saturn. Its glare falls with the world's distance as d^-0.6 (0.05 frame heights from Earth), the flare's gain as d^-0.5. The world hides the disc by depth. The flare takes the light that passes the world: 24 strips across the disc, each at its own height, each through Earth's air from the transmittance table. So the Sun dims and reddens as it sets behind the limb, more the closer the eye. Star Chart's numbers are display values; the pass decodes them before three encodes the output. The flare fades out a quarter frame past the edge.

The clouds (Tom, 2026-12-06: clouds next; the noise clouds looked fake, so NASA's map) come from the Blue Marble (2002) cloud map: real MODIS clouds, two days in visible light and thermal infrared over the poles. Its grey decodes from sRGB to the clouds' reflectance R. The Clouds row scales their optical depth τ, for a slab that reflects R = τ(1 - g) / (2 + τ(1 - g)), g 0.85; at 1 the clouds stand twice as thick as the map (Tom, 2026-12-06: 'clouds can also be thciker and whiter'). Each cloud's shadow is the field one step toward the Sun: the step 6 km up, turned into longitude and latitude on the map.

The winds carry the clouds (Tom, 2026-12-06: 'pls these need to e improved with the dynamci cloud layer'). A first try slid two copies of the map and cross-faded them, as Jupiter's; Tom: 'it just ripples and repeass'. Now the map is the start of a cloud field that the winds carry on, with no reset. The fluid is Saturn's and Jupiter's (`flow.ts`) on Earth's zonal winds at cloud height: trade winds near -5 m/s, westerlies to 16 m/s at 42° N and 20 m/s at 50° S, polar easterlies near -4 m/s. Its stir makes weather eddies near 3 m/s, about 1500 km across; it has no vorticity confinement, as small curls marbled the clouds. Each step of 1800 true s moves the field by MacCormack's scheme: a step forward, a step back, half the round trip's error off, clamped to the four source texels; between steps the view reads one step ahead along the wind, so nothing jumps. Carried clouds thin by 0.1 reflectance a day, so thin wisps go in hours and thick cores last days (Tom, 2026-12-06: 'needs to eb a bit sharepr and mroe realsitic'). In slowly drifting patches over about half the globe, the map's own clouds grow back in over about 4 h; they only add, so clear sky in the map erases nothing. Cover holds near 0.11 over five days; the map's is 0.14.

Hurricanes (Tom, 2026-12-06: 'we need hurricanse setc', then 'Good, storms next'): three at a time, each in its own basin: the North Atlantic, the West and East Pacific, the South Indian Ocean, off Australia. A storm drifts west at 5 m/s in the trades and 1.6 m/s poleward; past 22° it turns north, then east. It grows over 1.5 days, lives 8 days and fades over the last 2, or as it crosses 32° to 42°; then a new one starts in a free basin. Its wind peaks at 25 m/s 300 km out, so a turn takes about 17 h; northern storms turn counterclockwise, southern ones clockwise. The wind is added to the fluid's for the clouds only. Each storm feeds its own cloud over about 3 h: a core about 500 km across, an eye about 70 km across, two log-spiral bands out to 1100 km that wind inward with the spin.

The Moon (Tom, 2026-12-06: 'lets get the moon in here', then the two maps) comes from NASA's CGI Moon Kit. LROC's colour map is the albedo. The normal map comes from LOLA's heights (16 px a degree): central differences on the sphere, scaled to 4096 × 2048. The Relief row scales it. Dust scatters as Lommel-Seeliger: the colour times 2 / (μ0 + μ), on the smooth sphere, so the full Moon stays bright to the limb. Earth and the Moon stand as one system at true scale. The Moon is 384,400 km out on an orbit tilted 5.145° to the ecliptic. It goes round once a sidereal month (27.32 d) on Earth's clock. It starts at today's phase, from the synodic age (new moon 2000-01-06 18:14 UTC). It keeps its near side, longitude 0, toward Earth. The picked body stands at the origin at unit size; the other stands at its true place and size in those radii. From the Moon, Earth turns on in the sky. Tom kept both bodies in each other's sky (2026-12-06, 'Keep both, true sky').

The aurora (Tom, 2026-12-06: 'volumetric and raymarched aurorae') stands on the auroral ovals round the geomagnetic poles (IGRF-14, 2025: 80.8° N, 72.6° W, and its antipode). Each oval sits 15° from its pole at magnetic noon and 23° at midnight, and is brightest near midnight. Noise folds and curls the curtains; a thin bright sheet stands in a softer glow, with a fainter arc 2.2° poleward and a faint diffuse band. Rays streak along the sheet. By height: oxygen green (557.7 nm) from a base near 100 to 120 km, falling over about 38 km; oxygen red (630 nm) above 160 km; a nitrogen violet (427.8 nm) fringe at the base. Only a dark sky shows it. The curtains move in screen time, not the toy's clock; reduced motion holds them. The light saturates softly, so curtains seen edge on at the limb glow brightest. The curtains' noise varies only with the bearing round the magnetic axis, so a strip per hemisphere holds it; each render draws the strips once and every march step reads them (Tom, 2026-12-07: 'Yes, aurora first'). The picture is the same as the noise in every step (largest pixel difference 0.0005); the aurora costs 0.7 ms a frame, not 3.4 ms (1088 × 1498, Night crescent, WebGPU).

The thunderstorms (Tom, 2026-12-06: 'Yes, storms') flash in the night side's clouds. Cells of 3° cover the map. A storm needs thick cloud that stands out from its region: fronts and convective clusters (Tom, 2026-12-06: 'not random and so dense and only appear in cloud storm fronts'). The test reads the carried clouds, so the storms move with them (Tom, 2026-12-06: 'Good, storms next'). Each fluid step writes a cell map, one texel a cell: the field's mean in the cell, and its mean about 22° across. A storm needs reflectance over 0.28 to 0.42, 0.03 to 0.1 brighter than its region; hurricane cores pass. Land and the tropics get more; none past 58° of latitude. A slow noise field over the sphere turns whole systems on and off over about a minute, so nearby storms rise and fade together. A storm flashes every 2 to 7 s, each time at a new spot in its cell. A flash dies over about 0.2 s and flickers every 50 ms or so, as return strokes do. Its glow has a core near 35 km and a halo near 100 km. Only thick cloud shows it (reflectance 0.15 to 0.4), so it takes the cloud's own shapes. The flashes run in screen time and fade out with the pace: none on an idle page, none under reduced motion.

Saturn's bands (Tom, 2026-12-06: 'we could use our fire / smoke fluid sader to do the hex storm and betwee bands', then 'finer nad more subtle', 'keep the top storm hexagonal') need no map. A profile holds the albedo and the east wind by latitude. The winds follow Cassini's cloud tracking (García-Melendo and others, 2011): 0.42 km/s at the equator, jets at 47°, 61°, 75° and 89°. The colours are read from Cassini's mosaics: cream at the equator, a blue-grey north pole, a golden south pole. A stable fluid on a 512 x 256 longitude-latitude grid, with the sphere's metric, stirs the eddies: advection, vorticity confinement, 16 Jacobi steps, relaxation to the jets over a day. Two flow maps carry each texel's start point and cross-fade every 3 true days. Each map holds only the eddies' share; the paint pass adds the jets' turn, so half floats keep their precision. The band map (2048 x 1024) repaints at most every 50 ms, on Saturn only. The hexagon bends the band lines near 77° N into six sides and stands still on the turn; the eddies are quiet there. Each pole has a spiral vortex that turns in about 12 h. The rings (Tom, 2026-12-06: 'Yes, commit') lie in the equator plane and do not turn. Their profile (`ringdata.ts`) holds optical depth, colour and dust by radius, 4096 texels from the D ring to past the F ring, after Colwell and others (2009): the C ring, the B ring's four parts, the Cassini Division, the A ring with the Encke and Keeler gaps, the F ring's core and sheath. Each face is a classical slab with single scatter: the lit face reflects, the unlit face passes light through, so the dense B ring goes dark from behind. Two Henyey-Greenstein lobes mix by dust: -0.3 for ice, 0.75 for dust. Single scatter alone leaves the B ring a quarter as bright as seen, so a gain of 4 stands in for multiple scatter. Finer ringlets and wakes fade out where a pixel spans them; a few grains glitter as the eye moves. A ray to the oblate planet casts its shadow on the rings; a ray to the ring plane casts the rings' shadow on the clouds, by the depth there. The cut Inside the A ring (Tom, 2026-12-07: 'direct the chat with the ring cut with the ice objects as well to start'; 'Yes, commit') stands in the A ring's middle, 2.15 Saturn radii out, among its blocks (`ringfield.ts`): about 14,800 lumpy ice blocks, 0.3 to 6 m, sizes on a power law with q 3 (Cuzzi and others, 2009), in a layer with a 5 m spread, out to 120 m round the eye. Their number gives the ring's optical depth there; their albedo is 0.5, tinted by the ring's colour. The field stands at the eye and is scaled 10,000 times about it, so near blocks fit the clip planes and look the same; the cut brings the near plane in. Saturn stands over them, with a 70° lens. The blocks shade each other (Tom, 2026-12-07: 'Blocks shade blocks', then 'Yes, commit'): each block takes the sunlight that passes the layer between it and the Sun, exp(−τ × share / sin B), where the share is the layer's part on the Sun's side of the block (a normal spread) and B the Sun's height over the ring plane. With the Sun 4.7° under the plane, the lowest blocks stay lit and the rest stand dark against Saturn. It is worked out once as the cut opens, in the blocks' colours. The lit blocks glitter (Tom, 2026-12-07: 'Yes, commit glitter'): frost facets about 12 cm wide, each tilted at random; 40 % of them are smooth enough to glint, a Phong lobe of power 250 at 80 times a lit block's light, times the block's share of the Sun (`ringglint.ts`). The cut Over the A ring (Tom, 2026-12-07: 'slightly above the ring at a villeneuvian angle so that we can see the rocsk', then 'Yes, commit') stands 15 m over the layer's lit face (Tom, 2026-12-07: 'a bit lower so we're a bit more amongst'), at the same place, with a 50° lens. The Sun is south of the rings, so the frame stands south up and the lit face is the floor (`flip`). Past the near blocks a far band of about 32,000 big blocks, 1.5 to 6 m on the same law, reaches to 600 m (Tom: 'more rocks going into the distance where they fade out into the raymarch'); only the lifted eye sees it. Past them the layer is a floor out to 60 km, fading in from 420 to 590 m (`ringfloor.ts`): a classical slab's lit face, single scatter, its cover 1 − exp(−τ / μ), so it is clear looking down between the blocks and solid at a graze; Saturn's lower half shows faintly through it. Wakes (tens of metres) and ringlets (kilometres), long along the orbit, change its depth and brightness. It draws after the planet and before the blocks, with no depth test, so it hides the planet under the horizon. Wisps of fine ice dust (Tom, 2026-12-07: 'volumetric wisps that can be baked'; 'Yes, commit') fill both ring cuts (`ringwisps.ts`): a 64³ ridged value noise volume, baked once the first time a ring cut shows, tiled 160 m across the orbit, 640 m along it and 40 m up. A box 1,300 m wide and 60 m tall round the eye marches 32 steps a pixel. The dust thins with height (a 12 m scale) and toward the box's sides; each step takes the sunlight through the layer on the Sun's side, as the blocks do, and scatters it forward (Henyey-Greenstein, g 0.55). Distant blocks fade into the wisps, then into the floor. Saturn's lit face lights the blocks too (Tom, 2026-12-07: 'Yes, Saturn's glow', then 'Yes, commit'), at its true strength: the scene's Sun over pi times Saturn's albedo, 0.5, its lit share as seen from the field, and its solid angle, (1 / 2.15)²; about 9 % of full sunlight, in Saturn's cream (linear 1, 0.86, 0.62). The disc is 55° wide, so its light wraps past each block's terminator. Saturn sits in the ring plane, so its light comes in low (a mean height of sin 0.2): each block takes half through the layer above it and half through the layer below. The cut Daphnis (Tom, 2026-12-07: 'the moon that wobbles on oe saturns rings', 'Yes, Daphnis', then 'Yes, commit') looks along the Keeler gap at Daphnis (`daphnis.ts`), a lumpy moonlet 8.6 × 8.2 × 6.4 km (Porco and others, 2007), its long axis toward Saturn, at 136,505 km and 60° from the Sun's side toward dawn. The ring shader draws the gap sharp, 136,485 to 136,527 km, in place of the profile's two texels: near, soft edges a pixel wide; far, the gap's share of the pixel. Daphnis raises waves on each edge downstream of it: ahead on the inner edge, behind on the outer, each 3π times the edge's distance from Daphnis long (about 190 and 210 km), 1.5 km high, fading over about 600 km (after Weiss and others, 2009). The eye stands 360 km ahead of Daphnis and 60 km over the lit face, south up, with a 20° lens. The gap's vertical waves and their shadows are not drawn.

Jupiter (Tom, 2026-12-06: 'Cassini 2000 map', 'Vortices in the fluid', 'smoothing is good i think') wears Cassini's map of December 2000 (PIA07782): 3600 × 1800, equal steps of planetocentric latitude and longitude, east to the right. Saturn's fluid carries it, on Jupiter's own winds after Limaye (1986) and Tollefson and others (2017): jets from pole to pole, the fastest 155 m/s at 23.7° N. Two copies of the map stand half a 1-day phase apart, and each rides one flow map. The jets turn each copy by their speed times its age, so the bands slide east and west in turn; a copy shows most at mid-life and none as it starts again. 18 ovals read off the map by eye (the Great Red Spot, the white ovals near 37° S, small ovals, a dark barge, the northern ovals) add their own wind to the fluid's goal, along their ellipses and fastest just inside the rim, 40 to 120 m/s. Inside each oval the jets go calm, so the oval holds its place and the fluid spins it: anticyclones counterclockwise in the south and clockwise in the north, cyclones the other way. The fluid moves in steps of at least 1800 true seconds, because smaller steps round away in the half-float displacement maps. The view runs one step behind and blends from the last displacement map to the new one, so the eddies never jump. The paint map repaints every frame, on Jupiter only. The map has no data south of about 81° S, so that cap is one flat grey. Its air (Tom, 2026-12-07: 'Looks right, commit') is a shell 110 km over the cloud tops: hydrogen's Rayleigh scatter near 0.6 bar, 0.6 of Earth's sea-level depth, scale height 22 km, and a faint yellow haze, depth 0.12, forward lean 0.65. Lit, the limb takes a thin blue-grey edge. The Galilean moons wait for Tom.

Saturn's seven largest moons (Tom, 2026-12-06: 'Moons as points') show as lit dots with small B612 names on the pull back: Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus. Distances, sizes, periods and inclinations come from JPL; the place along each orbit is a fixed spread, not today's. They run on Saturn's clock, the way it turns. A dot grows with the moon (1.5 to 4 px), dims with its phase and in Saturn's shadow, and hides behind the planet. A name gives way to the rings and to a larger moon's name. The layer is DOM over the stage (`ui/points.ts`); it fades in just past the full view and hides in a camera cut and while a visit's intro glides in (Tom, 2026-12-07: 'take off moon labels during the probe intros').

Titan (Tom, 2026-12-06: 'titan for saturn') is a sub-view of Saturn, opened from Saturn's Moons ribbon. It stands on its point's orbit (`satellites.ts`): 1,221,870 km out, 15.945 days a lap, 0.349° to Saturn's equator, so its globe sits on its dot. It keeps longitude 0 toward Saturn. Its axis is Saturn's. On Titan's sub-view Titan stands at the origin at unit size, and Saturn 475 Titan radii away at 23.4 radii, about 5° across; the rings show edge on. Saturn turns on in Titan's sky. The eye rides the orbit (Tom, 2026-12-06: 'Ride the orbit'): after the rig places it, the whole rig turns about Titan so Saturn holds one spot in the frame, toward the upper right (portrait: the top), its axis up. The camera then sees Titan's far face, and the Sun's light sweeps round both over each lap. A drag still turns the view; a cut still takes over. The Moon keeps its side-lit view for now. The points layer hides on a moon sub-view. The haze hides the ground: an orange disc (linear 0.55, 0.27, 0.06), Minnaert's law with k 0.75, faint bands along the latitudes. With the Filter on Near IR (Tom, 2026-12-06: 'Yes, fetch it'), the ground shows through: Cassini's 938 nm map (`maps/titan.webp`, PIA19658), rolled so longitude 0, the face toward Saturn, sits at the map's centre. Face on, the ground takes 0.75 of the colour and the haze the rest; a slant path hides it toward the limb. The map's mean is dark, so its gain is 1.4. The mosaic's seams are blended out (Tom, 2026-12-06: 'can the near IR stiches be blended'); where Cassini saw no ground, the map is clear and the haze stays. The northern seas catch the Sun's glint (Tom, 2026-12-06: 'reflectivity for the oceans etc vis a vis the sun'): the seas are the map's dark ground past 58° N, read from a coarse level of the map; the glint is a sharp lobe for the Sun's image and a broad sheen for the haze's bright aureole round it (0.3 of the peak, power 30), Schlick's Fresnel with F0 0.015 (methane and ethane), dimmed by the haze down and back up (depth 0.25 at 938 nm). In today's northern autumn it shows only at high phase, from beyond the north pole, near a sea's noon. The Sun glint cut (Tom, 2026-12-06: 'add aglint cut but also rotate titan so the glitn goes over more glitn surface') turns Titan till Kraken Mare's spot, 71° N 55° E, reaches noon: Saturn's moons run ahead of Saturn's clock by that step (`ahead` in `main.ts`; the points layer takes it too), and Saturn's own clock and clouds do not jump. The eye stands behind the north pole, 5 radii out at 44.47° over the equator plane opposite the Sun, aimed at the spot with a 12° lens. As time runs, the glint drifts west across the sea. Cuts: Before Saturn (Titan before Saturn, the rings edge on behind it), Cassini portrait (the full disc), Sun glint (the glint on Kraken Mare, in the near infrared).

Phobos (Tom, 2026-12-06: 'phobos for mars'; 2026-12-07: 'Yes, open lit', then 'Good, commit') is a sub-view of Mars, opened from Mars's Moons ribbon. Phobos and Deimos show as dark grey points on Mars's pull back: 9,375 km and 23,458 km out, 0.319 and 1.262 days a lap (Wikipedia). Phobos is a lump, not a sphere (`world/phobos.ts`): an ellipsoid with radii 12.95, 11.30 and 9.16 km, its long axis toward Mars, with slow swells, Stickney and the 16 other named craters over 1.5 km at their listed places, and 40 unnamed ones. They are cut into a 256 × 128 sphere on the CPU at boot; each vertex takes its normal from the shape. The shader adds small craters in three sizes (about 900, 350 and 150 m) and five families of grooves as chains of pits, as a bump from the height's screen slopes. Each size fades where one pixel spans a quarter of it; the grooves fade toward the trailing apex. The ground is dark: the Moon's map mean times 0.071 over 0.12, the two albedos; faintly mottled, less red round Stickney, Lommel-Seeliger. From Phobos, Mars spans 42°. Phobos opens with Mars lit behind it: its clock runs ahead till its far face, 155° E, reaches noon, so the Sun stands behind the eye. Two cuts, in Mars's frame, so each shows the same face: HiRISE (2008: Stickney toward the limb, the Sun over the leading apex) and Before Mars (the far face before Mars's lit disc). A cut's `noon` spot runs the moon's clock ahead the same way; Titan's Sun glint uses it. In WebGL2, Phobos shows a few seconds late on first view, while its shader compiles.

Io (Tom, 2026-12-06: 'io for jupiter'; 2026-12-07: 'Yes, fetch it', then 'io looks good') is a sub-view of Jupiter, opened from Jupiter's Moons ribbon. Jupiter's four big moons show as points on its pull back: Io, Europa, Ganymede and Callisto, tinted sulphur yellow, pale ice, and darker ice and rock (JPL; Wikipedia's sidereal periods). Io stands on its point's orbit, 421,800 km out, 1.769 days a lap, and keeps longitude 0 toward Jupiter; from Io, Jupiter spans 19.5°. Its ground is the USGS colour mosaic from Galileo and Voyager (`maps/io.webp`, 2048 × 1024, longitude 0 at the centre, east to the right). The map reads dark and olive beside Jupiter, so `world/io.ts` lifts it 1.9 times and tints it (1, 1.16, 0.68) toward Galileo's true-colour disc of July 1999; Minnaert's law, k 0.8. Io opens with Jupiter lit behind it, as Phobos does. Two cuts, in Jupiter's frame: Galileo portrait (PIA02308: the disc at 0.3° N, 137.5° W, the Sun behind the camera, from 7 radii) and Before Jupiter (Io small before Jupiter's clouds, after Voyager 1). Two umbrella plumes stand on Io (Tom, 2026-12-07: 'they should be volumetrics that animate'): Pele, 300 km high and 600 km in reach, and Prometheus, 100 km and 150 km. Each is a 40-step ray march through a box over its vent: a stem rushes up, a thin canopy fans out with ribs that drift outward, and dust snows down past the rim; slow billows heave the roof. Each vent erupts in spells (Tom: 'they'll stop emiting sometimes too'): the stem stops first, and the canopy thins out 25 s later. The box floor bends with Io's ground. Half the scatter is Rayleigh (Tom, 2026-12-07: 'proper rayleigh in the raymarched plumes'): gas and the finest grains scatter as wavelength to the -4, (0.43, 1, 2.44) at 680, 550 and 440 nm, with Rayleigh's 3/4 (1 + cos²) phase; sunlight that crosses the canopy loses its blue. The rest is dust, Henyey-Greenstein g 0.6. The dust is lit while the Sun stands over the vent and scatters forward (Henyey-Greenstein, g 0.6). The plumes move in screen time and hold under reduced motion. Io's night side glows with lava (Tom, 2026-12-07: 'we also want some night time lava lakes and glow'): eleven hot spots after Galileo's and Juno's maps (Loki Patera strongest, then Pele, Pillan, Tvashtar, Prometheus, Marduk, Kanehekili, Janus, Amirani, Thor, Masubi), each a hot core plus the dark patera floors in its reach; every dark floor glows a little. Worley cracks in the crust and a slow flicker move it. The glow runs from red crust to orange melt and climbs a soft shoulder, 1 − e^(−heat), so no channel clips. It shows only past the terminator. Io's shadow on Jupiter is not drawn yet.

Venus (Tom, 2026-12-06: 'Yes, commit Venus') shows its cloud deck, drawn in code: no public-domain map of the cloud tops exists. The globe turns backward with the equator's cloud tops, once in 4.45 days (100 m/s, 70 km up), so the deck moves at its true pace; the ground's 243-day day stays on the card. A profile holds the albedo and the drift by latitude: cream, whiter polar hoods with a bright collar near 64°. The wind stays near 100 m/s to 50° (Khatuntsev and others, 2013), so mid-latitudes lap faster and run ahead; streaks drift on that, in two phases of 1.5 true days that cross-fade, as Uranus's. The streaks lean poleward against the flow, so they bow into chevrons. The dark Y lies on its side: a stem on the equator, arms ahead of it to 38°, and a fainter second Y on the far side. Dark marks tint toward ochre; light ones toward white. Its air (Tom, 2026-12-06: 'Looks right, commit') is a thin shell 40 km over the cloud tops: CO2's Rayleigh scatter near 40 mbar, 0.0625 of Earth's sea-level depth, and the upper haze's droplets, depth 0.15, forward lean 0.65. Lit, the limb takes a faint blue edge. Two cuts: Mariner 10 (nearly full) and Ring of light: 30 radii behind, the Sun 0.6° off the line and just hidden, so the haze lights a ring all round. Nearer in, the limb's air stands in the planet's shadow and only an arc lights. With the Filter on Near IR (Tom, 2026-12-06: 'can we get venus surface too like titan etc', then 'Yes, fetch it'; 2026-12-07: 'Good, commit'), the hot ground glows through the night side, as Venus Express and Parker Solar Probe saw it near 1 µm: Magellan's heights (`maps/venus-relief.webp`) set the ground's heat, 737 K at the mean radius, 8 K cooler a kilometre up, and Planck's law at 1.01 µm turns heat to glow, so the lowlands glow and Ishtar Terra, Maxwell Montes and Aphrodite Terra stand dark. The map is blurred about 50 km, as the clouds blur the glow. Sunlit cloud outshines it, so the day side shows none; toward the limb it dims. The ground keeps its own 243-day turn: inside the globe, which turns with the cloud tops, its map turns back by the difference. With the Filter on Radar (Tom, 2026-12-07: 'Go for radar and thermal IR'), the clouds go and Magellan's radar map shows the ground, day and night (`maps/venus-radar.webp`, loaded on the first pick); it turns with the ground's 243-day day, as the near-infrared glow does.

Mercury (Tom, 2026-12-06: 'Yes, both' for the maps; 'Looks right, commit') stands first under Rocky at 2,439.7 km, tilted 0.034°, turning once in 58.646 d (1,407.5 h). The colour is USGS's MESSENGER MDIS 3-colour mosaic (665 m a pixel, −180 to 180° E), area-resampled to 4096 × 2048. The mosaic is stretched blue and tan, so the toy tones it: log contrast times 0.45 round the geometric mean, 35 % of its colour differences over a warm grey (1.04, 1, 0.9), and a mean luminance of 0.28, near the Moon map's. Gaps near the poles take the colour round them, from a normalised blur. The map is WebP at quality 80. The normal map comes from USGS's MESSENGER DEM v2 (665 m a pixel, in half metres, 0 to 360° E, rolled to start at 180° W): an area resample, central differences on the sphere, slopes stored 8 times steeper (`SLOPE_GAIN`), WebP at quality 60. Bare regolith scatters as the Moon's does: Lommel-Seeliger. Two cuts: MESSENGER (a near-full disc, 5.6 radii out) and Toward the pole (low over the cratered north, where the Sun only grazes).

Mars (Tom, 2026-12-06: 'Yes, both' for the maps; 'Looks right, commit') stands under Rocky at MOLA's radii, 3,396.2 km by 3,376.2 km, tilted 25.19°, turning once in 24.6229 h. The colour is USGS's Viking MDIM 2.1 colourised mosaic (1 km a pixel), scaled to 4096 × 2048 and saved as WebP at quality 87 (Tom: 'better higher res less crushed'). The normal map comes from MOLA's heights (16 px a degree, 0 to 360° E, rolled to start at 180° W): an area resample to 4096 × 2048, then central differences on the sphere. True slopes at that scale are too small for 8 bits, so the map stores them 8 times steeper (`SLOPE_GAIN`); the shader scales them back, and Relief 1 gives MOLA's slopes. Dust darkens to the limb less than Lambert and more than the Moon: half Lommel-Seeliger, on the smooth sphere. Two cuts: Viking approach (the full disc, 6.2 radii out) and Dawn line (long shadows over the volcanoes and canyons). Thin air (Tom, 2026-12-07: 'Good, commit') is a row in `AIR_LOOKS`: CO2 at 6.1 mbar, about 1% of Earth's column, 11 km scale height; light butterscotch dust, depth 0.15, so the disc keeps its colour and the day edge takes a faint haze. The residual ice caps (Tom, 2026-12-07: 'Good, commit') are drawn in the shader over the map: the north cap, water ice about 1,100 km across on the pole; the south cap, CO2 ice about 400 km across, 3° off the pole toward 315° E. Dusty off-white; noise frays the edges, and MOLA's steep trough walls thin the ice, which cuts the spirals. Three local dust storms (Tom, 2026-12-07: 'Good, commit'), each about 1,000 to 1,500 km across, sit at Acidalia's front by the north cap, at Utopia and at Solis Planum. Each is a soft disc of pale yellow dust, broken into billows by two noise scales, and hides the relief under it.

KELT-9b (Tom, 2026-12-06: 'The extremes first') is the first far world, in the tray's Far worlds group (Tom: 'One Far worlds group'). No map of a far world exists: its look comes from what is measured (the NASA Exoplanet Archive). It is locked face to its star, so its heat map stays fixed toward the star (`locked.ts`). Its own heat glows. T⁴ steps from the night side's 2,400 K to the hottest point's with the star's light, so the day side's disc mean is the measured 4,579 K. The glow is a black body's colour: Planck's law through the CIE 1931 observer, with the Sun's light as white (`stars.ts`), Tom's pick over KELT-9's light as white (2026-12-06). KELT-9 lights it too, in its true colour (9,270 K, blue-white) and at its true size, 39° across; the wide disc sets over a band, not a line. Albedo 0.05 (measured: under 0.14). Winds carry a faint grain east at 4 km/s, on two cross-faded phases of 8 h. The exposure's unit is the starlight on a white card, so a white card in full starlight shows near 1.12. It keeps the hue: the light times 1.12, times its luminance to the power −0.4. Every far world uses this one camera. The star shows Star Chart's face (below); its glare and gain stop at 0.12 and 1.2, so the disc fills the sky, not the flare. The card's orbit mark shows KELT-9 at true scale inside the one orbit, 0.0337 AU out (`farorbit.ts`). No moons. Cuts: Day side, Before its star.

TrES-2b (Tom, 2026-12-06: 'Yes, TrES-2b') is the darkest planet known. It reflects under 1% of its starlight; the best fit is 0.04% (Kipping and Spiegel, 2011). So its look is its own heat on a black ball. The day side's mean is 1,873 K: its 1,466 K equilibrium with no heat carried round. The night side is not measured; it takes a hot Jupiter's usual 1,000 K. Under the far worlds' one camera the day side glows a dim ember brown, and the night side is black. TrES-2, a G0 star at 5,850 K, lights it near white and spans 16.8° of its sky. Cuts: Day side; Grazing its star, from behind the world 6.4° off the star's line, as its orbit tilts to Earth, so the world sits on the star's edge.

LTT 9779b (Tom, 2026-12-06: 'Yes, LTT 9779b') is the shiniest planet known: its silicate clouds reflect 73% of its light (CHEOPS, 2025). Under the far worlds' one camera it shows near white, warmed a little by LTT 9779, a G7 star at 5,443 K that spans 30.5° of its sky. Its own heat (day side 2,260 K, night side under 1,330 K) adds little. Sizes are the NASA Exoplanet Archive's: 4.72 Earth radii, 0.01679 AU. Cuts: Day side; Crescent by its star, a bright crescent beside the star's wide disc.

WASP-12b (Tom, 2026-12-07: 'Yes, WASP-12b') is the planet its star eats. Its day side glows at 3,128 K (TESS); its night side is under 2,529 K, so it takes a hot Jupiter's usual 1,500 K. It has no clouds and reflects almost nothing (albedo 0.05). WASP-12, a 6,265 K star, spans 39.3° of its sky. Its star's tide stretches it into an egg: Love number 1.55 (CHEOPS, Akinsanmi 2024) gives axes 1.071, 0.976 and 0.953 times its mean radius, toward the star, along the orbit and along the axis (Correia 2014; Tom: 'Yes, now the egg'). The egg stays on its star as the globe turns. A faint outflow leaves the side that faces the star, past the inner Lagrange point (1.76 radii), and curls ahead along the orbit (Hubble saw the gas in 2010; the stream's shape follows Lai 2010; Tom: 'Yes, ship it'). It is a soft glow in its star's light; clumps drift out at about 30 km/s. Sizes are the NASA Exoplanet Archive's: 1.965 Jupiter radii, 0.0234 AU. Cuts: Day side; Side on to its star, the egg's long axis across the frame.

A far world's star takes Star Chart's face (Tom, 2026-12-06: 'let's use the shader etc from star chart fully'; step 1, the surface, 2026-12-07: 'Yes, commit'). The code is a TSL copy of Star Chart's photosphere (`starchart/render.js` SKY), under a K mark in `star/`; the toy imports nothing from Star Chart. The disc stands square to its own sight line, and each pixel traces a ray to the star's sphere, so the face maps exactly at any size. On the face: boiling granules, the supergranule network, swirls, dark filaments, plage, faculae toward the limb, and sunspot pairs along each active region's axis (the leader whole, the follower broken). Detail under about two pixels fades out. The regions are seeded by the star: 5 to 35° from the equator, tilted toward it by Joy's law. Each star has a row by its spectral type (`star/rows.ts`): TrES-2 and LTT 9779 take the Sun's, WASP-12 Procyon's, KELT-9 Sirius's, a smooth face with no granules and no spots. The star turns once per its day (TrES-2 about 28 d, LTT 9779 about 45 d, WASP-12 about 53 d, KELT-9 about 1.1 d), its axis tilted from the orbit's pole by the measured angle (WASP-12 59°, Albrecht 2012; KELT-9 87°, Ahlers 2020). The tones are Star Chart's: its film curve, then its Sun ramp's light. The colour is the Planck ramp (Tom's pick): each patch takes the black body whose light is that patch's, so a spot or the limb is cooler and redder. A Sun-like face shows near white. Every face takes one base light, 3. Past the limb (step 2, Tom, 2026-12-07: 'Yes, commit'), the billboard reaches out to where the corona fades: 1,440 Mm over the limb, at most 75° from the star's centre. Each pixel finds where its ray passes the star; that height over the limb, in Mm, sets Star Chart's rim. The corona is an inner glow with fine rays (a 55 Mm scale height in the Sun's row) and broad streamers (360 Mm); it turns with the star and takes the star's own light. The chromosphere is a thin rim 3 to 12 Mm high with a ragged fringe of spicules, and a glow at the face's very edge. Its colour is H-alpha's pink-red (Tom's pick): the Balmer lines, H-alpha five times H-beta as in prominence spectra, through the CIE 1931 observer. A layer thinner than a pixel keeps its light, not its peak. The levels are Star Chart's, so the corona is faint and the flare's glow hides most of it. KELT-9 has no chromosphere. The face's limb brightens a little toward the corona (Star Chart's limb mix: 0.12, 0.1 for WASP-12 and KELT-9). The loops, prominences and flares come next (`stimming-m52e`).

Uranus (Tom, 2026-12-06: 'yes uranus good for now') lies on its side. Its IAU north pole leans 82.23°, and the day runs backward about it: 17 h 14 min 52 s (Lamy and others, 2025). It needs no map and no render targets. A profile holds the albedo and the wind by latitude, in the 2020s season: a pale cyan disc, faint bands, a paler and greener summer cap in the north, a dimmer winter south (colours after Irwin and others, 2024). The winds follow Sromovsky and others (2015): 0.08 km/s against the turn at the equator, a jet of 0.25 km/s near 58°. Faint streaks drift on them in the shader: two noise phases of 3 true days, cross-faded, each from a new seed. Cuts: Pole on, and Voyager 2's Departing crescent.

Neptune (Tom, 2026-12-07: 'Good, commit') is the second ice giant: 24,764 km, tilted 28.32°, turning once in 16.11 h. It uses the ice giant shader. The profile holds a deep blue disc, a dark belt at the spot's latitude and a brighter summer south (colours after Irwin and others, 2024). The winds follow the Voyager 2 fit of Sromovsky and others (1993): 0.4 km/s against the turn at the equator, jets near 72°. Bright methane clouds form near 44° S, 28° N and 68° S, as noise carried on the winds over cross-faded 2-day phases. A dark spot after Voyager 2's Great Dark Spot sits at 22° S with a bright companion cloud on its south edge, and drifts at its latitude's wind. Over them lie Hubble's own clouds: OPAL's colour map of 31 August 2026. The map keeps only the bright clouds: red (F657N) over its row's median less half the green, so the high clouds rise and the limb streaks do not. The limb and the north past about 50° N, where Hubble saw no data, are masked; the result is a 720 × 360 lossless WebP of 13 KB. The clouds ride the winds from the map's day with no reset. Each cloud turns whole at its band's centre wind (`CARRIERS`), so the jets do not shear it into a ring. A streaky grain fixed to each cloud breaks up the map's clipped core. Cuts: Voyager 2 (the disc over the dark spot) and the Farewell crescent.

Pluto (Tom, 2026-12-07: 'Good, commit') is the first dwarf, in its own tray group, Dwarfs: 1,188 km, its IAU north pole tilted 57.47°, so it turns backward once in 6.387 days (122.5° by the card). Its face is the USGS New Horizons global mosaic of July 2017, 300 m per pixel, resized to 2048 × 1024 grey (175 KB). The south past about 35° S lay in polar night during the flyby: it is filled from the edge band's tones, easing to the map's mean over 25° with a faint mottle, blended over 4° at the seam. The code tints the grey through three stops read by eye from New Horizons' MVIC colour: tholin red-brown, tan and nitrogen-ice white. The light is half Lambert, half Lommel-Seeliger. Pluto's haze (Tom, 2026-12-07: 'Good, commit') is a row in `AIR_LOOKS`: blue tholin grains, depth 0.02 straight down, a 50 km scale height, a 250 km top; the N2 under it is about 0.02% of Earth's column. The lit face barely shows it; the long path at the limb gives a thin blue ring, strongest on Looking back. Cuts: New Horizons (the lit disc over the heart) and Looking back (a thin crescent with the Sun behind).

The card, the article and the clock are DOM over the stage.

### Uniforms

| Uniform | Set by |
|---|---|
| Earth `season` | Today's date, or the Dev Season row |
| Earth `glint`, `relief` | The Dev rows |
| Clouds `amount` | The Dev Clouds row |
| Aurora `strength` | The Dev Aurora row; 0 hides the shell |
| Aurora `time` | Screen seconds times the pace |
| Storms `strength` | The Dev Lightning row; 0 hides the flashes |
| Storms `time`, `pace` | Screen seconds times the pace; the pace itself |
| Moon `relief` | The Dev Moon Relief row |
| Saturn `phase`, `spin`; flow `dt`, `time`, `phase`, `prev` | Saturn's true clock, at each repaint |
| Air `strength` | 3 (the Sun's light) times the Dev Air row |
| Sun `src`, `glare`, `gain`, `light`, `tint` | Each frame, from the camera, the world's distance and the air |
| Post `grain`, `split`, `hal`, `dirt`, `dof` | The Dev Grain, Colour split, Halation, Lens dirt and Depth of field rows; with all five at 0 the final pass is skipped; Depth of field counts only on a moon with its world in frame |
| Post `sunAt`, `sunK`, `sunCol` | Each frame, from the flare's `src`, `gain`, `light` and `tint` |

## Sound

Muted by default; the shell's sound button turns it on. One layer (Tom, 2026-12-06: 'have the space rumble from star chart here'): Star Chart's space rumble, ported to `src/sound.ts`. Two deep noise beds, one per side, through two 140 Hz low passes, and twelve low sines round the Sun's root (A sharp, 116.54 Hz) at a quarter, three eighths and a half. It renders once into a 24 s stereo loop whose tail folds over its head. Star Chart's levels: bed 0.12, kit gain 0.385, its three-tap echo hall at 0.8. It rises over about 6 s. Left alone 90 s it fades over 4 s and stops; a pointer, a key or the wheel brings it back. A hidden tab stops it.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail()`: max 2, budget 2.6e6 |
| Slow-frame step | `detail()`, one rung |
| Idle | The loop and three's frame clock stop 60 s after the last input, after a 2 s ease; hidden, at once. The turn clock holds drift frames while it shows |
| Reduced motion | No turn, no sway; the world stands still; T shows no clock; the zoom jumps; a visit opens on the full view |
| Start-up | The renderer starts (20 s deadline on drawn frames), the scene compiles; shell default load line. Earth's and the Moon's maps load beside the renderer start; without them that globe stays grey. 400 ms after the intro the view glides in from ×32 to the most zoomed-in stop |
| Measured | Not yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.planetarium.world` | The picked world or moon |
| `stimming.planetarium.cardStyle` | The Dev card style |
| `stimming.planetarium.season`, `.glint`, `.air`, `.clouds`, `.aurora`, `.lightning`, `.relief` | The Dev Earth rows |
| `stimming.planetarium.views` | The Dev Views row |
| `stimming.planetarium.moonRelief` | The Dev Moon Relief row |
| `stimming.planetarium.sun` | The Dev Flare row |
| `stimming.planetarium.grain`, `.split`, `.halation`, `.dirt`, `.dof` | The Dev Grain, Colour split, Halation, Lens dirt and Depth of field rows |
| `stimming.planetarium.zoomWeight`, `.long*`, `.wide*`, `.blade` | The Dev camera rows |
| `stimming.planetarium.sound` | The shell's sound button |
| `stimming.quality` | The shell's Quality pick, site-wide |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js 0.186.1 | Library | MIT | `CREDITS.md` |
| NASA planetary fact sheets | Data: radii, masses, distances, tilts, days | Public domain | Not yet |
| IAU Minor Planet Center (March 2025) | Data: Saturn's moon count | Published result | Not yet |
| Wikipedia | Each body's source link in the article | A link only; no text is copied | The article's source line |
| Wikimedia Commons photos | Two photos per body in the article: `photos/<id>.webp` and `-2.webp`, 480 × 300; Jupiter's article opens with a third, `-3.webp`, its intro photo (Voyager 1, PIA01509); the large copy streams from Commons (`docs/plans/planetarium-photos.md`) | Each file's own: public domain, JPL image policy (credit) or CC BY-SA 3.0 IGO | Under each photo; `CREDITS.md`; credits page |
| Mankovich and others (2019), Saturn's rotation from ring seismology | Data: Saturn's day | Published result | Not yet |
| García-Melendo and others (2011), Saturn's winds from Cassini | Data: Saturn's wind profile | Published result | Not yet |
| Colwell and others (2009), Saturn from Cassini-Huygens, ch. 13 | Data: the rings' edges, gaps and optical depths | Published result | Not yet |
| Porco and others (2007), Saturn's small inner satellites; Weiss and others (2009), ring edge waves and the masses of nearby satellites | Data: Daphnis's size and orbit; the Keeler gap's edge waves | Published result | Not yet |
| Cuzzi and others (2009), Saturn from Cassini-Huygens, ch. 15 | Data: the ring blocks' size law and albedo | Published result | Not yet |
| Limaye (1986); Tollefson and others (2017), Jupiter's winds from Voyager and Hubble | Data: Jupiter's wind profile | Published result | Not yet |
| Cassini's Best Maps of Jupiter, PIA07782 (NASA/JPL/Space Science Institute) | Map: Jupiter's clouds, carried by the jets and the fluid | Public domain (NASA) | `CREDITS.md`, credits page |
| Sromovsky and others (2015), Uranus's winds from Keck and Hubble | Data: Uranus's wind profile | Published result | Not yet |
| Irwin and others (2024), Uranus's true colour | Data: Uranus's colours | Published result | Not yet |
| Lamy and others (2025), Uranus's rotation from its aurorae | Data: Uranus's day | Published result | Not yet |
| Sromovsky and others (1993), Neptune's winds from Voyager 2 | Data: Neptune's wind profile | Published result | Not yet |
| OPAL, Neptune 2026a colour map (NASA/ESA HST, PI: Simon, GO13937; DOI 10.17909/T9G593) | Map: Neptune's bright clouds | CC BY 4.0 | `CREDITS.md`, credits page |
| Pluto New Horizons global mosaic, 300 m, July 2017 (NASA/JHUAPL/SwRI; USGS Astrogeology) | Map: Pluto's surface | Public domain | `CREDITS.md`, credits page |
| Khatuntsev and others (2013), Venus's cloud-top winds from Venus Express VMC | Data: Venus's wind profile | Published result | Not yet |
| JPL Solar System Dynamics: planetary satellite mean elements and physical parameters | Data: Saturn's moons' orbits, sizes and albedos | Public domain (NASA) | Not yet |
| Blue Marble: Next Generation, January and July 2004 (Reto Stöckli, NASA Earth Observatory) | Map: Earth's colour; with the relief, the land mask | Public domain (NASA) | `CREDITS.md`, credits page |
| Black Marble 2016 (NASA Earth Observatory, Suomi NPP VIIRS) | Map: Earth's night lights | Public domain (NASA) | `CREDITS.md`, credits page |
| Topography (Jesse Allen, NASA Earth Observatory; GEBCO data) | Map: Earth's relief | Public domain (NASA) | `CREDITS.md`, credits page |
| The Blue Marble (2002) clouds (Reto Stöckli, Robert Simmon, NASA Goddard; MODIS) | Map: Earth's clouds | Public domain (NASA) | `CREDITS.md`, credits page |
| CGI Moon Kit (Ernie Wright, NASA SVS; LRO LROC and LOLA) | Maps: the Moon's colour; its normal map from the heights | Public domain (NASA) | `CREDITS.md`, credits page |
| Viking MDIM 2.1 colourised mosaic (USGS Astrogeology) | Map: Mars's colour | Public domain (USGS) | `CREDITS.md`, credits page |
| MGS MOLA MEGDR (MOLA Science Team, NASA PDS) | Map: Mars's normal map from the heights | NASA PDS data; credit the MOLA Science Team | `CREDITS.md`, credits page |
| MESSENGER MDIS 3-colour mosaic (USGS Astrogeology) | Map: Mercury's colour, toned | Public domain (USGS); cite the authors | `CREDITS.md`, credits page |
| MESSENGER global DEM v2 (USGS Astrogeology) | Map: Mercury's normal map from the heights | Public domain (USGS); cite the authors | `CREDITS.md`, credits page |
| IGRF-14 (IAGA, 2024) | Data: the geomagnetic pole for 2025 | Published result | Not yet |
| Hillaire (2020), A scalable and production ready sky and atmosphere rendering technique; Bruneton (2017), precomputed atmospheric scattering | Method: the air's tables, constants and march | Published method; no code copied | Not needed |
| Star Chart's space rumble (`starchart/choir.js` `renderBed`, `starchart/sound.js`) | Code: the rumble's loop, levels and echo hall, ported to `sound.ts` | This repo | Not needed |
| Star Chart's lens flare; `shared/flare.js`, after Buoy Business | Code: the flare's glow, orb, streak and ghosts, ported to TSL in `sun.ts` | This repo | Not needed |
| Star Chart's star (`starchart/render.js` NOISE, SKY and LUTS; `starchart/sun.js` rows and hash) | Code: the photosphere, its noise, rows and tone, ported to TSL in `world/star/` | This repo | Not needed |
| Winn (2008), Jenkins (2020), Albrecht (2012), Gaudi (2017), Ahlers (2020) | Data: the host stars' spins and tilts | Published result | Not yet |

## Tests and QA

- `tests/planetarium-turn.test.mjs`: the turn rule.
- `tests/planetarium-card.test.mjs`: the kit's ratio, compare mark and time words; the orbit scale; the card rows.
- `tests/planetarium-cuts.test.mjs`: every world's cuts, the world's frame, the eye and aim; Saturn's eclipse in the shadow; Earthrise over the horizon; a probe cut only on a world with a posed intro.
- `tests/planetarium-zoom.test.mjs`: stop weights, pull back, the orbit's scale and words, followers, glide, the swing's blade, lens distance.
- `tests/planetarium-air.test.mjs`: transmittance against the optical depths, the table's mapping, the multiple-scatter table.
- `tests/planetarium-sun.test.mjs`: the Sun's size by distance, glare and gain, its light past the limb strip by strip.
- `tests/planetarium-moon.test.mjs`: the Moon's age by date, its angle at new and full moon, its tilted orbit, the system's places and sizes.
- `tests/planetarium-satellites.test.mjs`: Saturn's moons against Kepler's third law, the way they run, Iapetus's tilt, the dots' sizes.
- `tests/planetarium-moons.test.mjs`: each moon sub-view's orbit record and world; a locked moon's day; Titan's radius, distance and period; the places with either focus; longitude 0 toward the world; the ride frame holds the world at its screen point; the noon step brings a spot under the Sun's meridian.
- `tests/planetarium-saturn.test.mjs`: Saturn's winds and turn, its colours, the profile; the rings' depth by radius.
- `tests/planetarium-jupiter.test.mjs`: Jupiter's winds, the Great Red Spot's lane, the poles, its colours and profile.
- `tests/planetarium-venus.test.mjs`: Venus's cloud-top lap, winds and drift, colours, the profile, the Y.
- `tests/planetarium-airshell.test.mjs`: the Sun's airmass, the phases' mean, every air look thin and its Rayleigh bluest.
- `tests/planetarium-uranus.test.mjs`: Uranus's winds, colours and profile; its pole, backward day, tray group and cuts.
- `tests/planetarium-neptune.test.mjs`: Neptune's winds, the carrier bands, colours, cloud bands and profile; its tray place and cuts.
- `tests/planetarium-pluto.test.mjs`: Pluto's tray group, radius, backward tilt and day, its place after Neptune and its cuts.
- `tests/planetarium-far.test.mjs`: star colours with the Sun as white, a black body's rise with heat, KELT-9's size from KELT-9b, the day side's mean heat, the penumbra, the heat table; TrES-2's size from TrES-2b, LTT 9779's from LTT 9779b, WASP-12's from WASP-12b, WASP-12b's egg from its Love number, the exposure's unit against KELT-9b's approved look, TrES-2b's day side.
- `tests/planetarium-star.test.mjs`: the Planck ramp at the star's own light, h times the light, cooler and redder when darker; the ramp texture's rows; Star Chart's Sun tone; a row per star, KELT-9 smooth; the regions in their belts; the rim's height and the billboard's reach; the chromosphere's colour; the cool weights.
- `npm run build`, `npm run check`; the pane at `/planetarium/`, `?gl`, `?gpu`; 1280 px, 375 x 812, 812 x 375.

## Known issues

- The menu icon is Limb (`shared/menu/icons/planetarium.js`), from the Star Chart icon round. The spike copy stays in `icons/spike/starchart-1/limb.js` while that round runs.
- On a phone, the card's rows cross the centred globe (Star Chart's phone placement).
- On a phone, the glide in runs under the shell's mobile notice, as Star Chart's (`stimming-g1jb`).
- On the full view the eye sees Saturn's north face; the Sun lights the south, as in 2026 (Tom, 2026-12-06: 'saturns realitic lean pls'). The hexagon is in polar night, and the full view sees the rings' unlit face, lit through. The true Sun is near 9° S of the rings; the scene's is 4.7° S.
- With no tone map yet, the sea glint's core clips to white.
- Close in, below about 2,000 km, the 4096 px maps go soft (about 10 km a texel).
- The fifteen maps can take about 500 MB of GPU memory with their mipmaps; all download at the start.
- The maps are 9.8 MB: past the 5 MB comfortable maximum, inside the 7.5 to 10 MB an S-tier toy may take.
- The aurora's sheets are about 20 km thick, real ones about 1 km; the jittered steps show as fine grain. The ovals do not answer the solar wind.
- The storms stand in fixed 3° cells on a still cloud map; a flash is a round glow, not a channel.
- The Moon has no libration, and Earth casts no shadow on it: no eclipses, no earthshine.
- Earth's season blends the colour only; the tilt toward the Sun stays fixed.
- The cloud map is 2048 px: about 20 km a texel, soft close in. No larger copy has a working link.
- The clouds have no relief of their own; they are a layer on the ground, so they show no parallax close in. They do not move or change.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-f492` |
| Plans | `docs/plans/planetarium.md`, `docs/plans/outthere.md` |
| Version | None |
