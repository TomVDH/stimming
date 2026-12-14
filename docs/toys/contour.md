# Contour map (`contour/`)

| | |
|---|---|
| Number | 73 |
| Dutch | Hoogtekaart /ˈɦoːxtəˌkaːrt/ (draft) |
| Motto | Mountains, flattened for your convenience. |
| Shelf | Main shelf (Tom, 2026-11-23), stage alpha, version 1.5 |
| Series | Science fair (Tom's pick) |
| Accent | `oklch(0.76 0.12 70)` |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |

## Idea

Idea 52, group B: press to raise hills; the contour lines and the height colours update live. Bean `stimming-79us`. Plan: [contour.md](../plans/contour.md), an MVP.
Tom, 2026-11-23: "lets promote this to main", with more interactivity and a better water infill for lakes. He picked Summit marks and the Smooth tool (bean `stimming-0n2b`).

## Rules

- The land is one grid of 512 x 512 heights on the CPU, 40 m a cell, from -420 m to 1,900 m.
- Contours every 20 m. Every fifth is an index line, every 100 m, bolder and labelled.
- The brush is a Gaussian. A press raises 300 m a second at its centre and eases in and out. A drag also lays 6 m for each cell it covers, so a swept ridge rises.
- A fixed rock grain shapes raised land, so a brushed hill is uneven. Digging is even.
- Smooth moves each cell under the brush toward the mean of its neighbours, so ridges soften and pits level out.
- The sea starts at the sheet's edges and floods through every cell below zero that it can reach, about 70 cells a second.
- Lakes: a priority flood from the sheet's edges gives each cell the level where its water spills. Cells under that level form lakes; a lake must be 2.5 m deep and 14 cells wide. It runs in a module worker (`fill.js`), at most ten times a second, about 60 ms a run with the flow below.
- A new land fills its small pits with a slight fall and keeps its six largest basins as lakes.
- A lake fills from its bottom to its brim in 1.5 s to 6 s, by its size. A hollow born under the brush stays dry until the brush leaves it, then the water pours in.
- A breached lake drains to its new level in about a second, on its old shore.
- Flow: each cell passes its rain one step down the filled surface (eight ways, steepest fall), in reverse flood order. A cell counts the cells that drain through it.
- Streams: dry land that drains 260 cells (about 0.4 km2) or more carries a stream, from its head to a junction, a lake, a river, the sea or the edge. A new stream runs in at 160 cells a second; a stream whose head stays put keeps its length.
- Rivers: a full lake spills from its outlet, the lowest cell on its shore. The river takes the steepest fall of the filled surface to the sea, another lake or the edge, and grows at 110 cells a second. On flat ground it meanders.
- Summit marks: a peak at least 120 m high that stands 55 m over a ring of 16 cells gets a triangle and its height. At most ten, 120 px apart, highest first. The number follows the peak as it rises.
- Labels keep their height. When the land moves, a Newton step pulls each label back onto its line. A label stands only where its line runs straight under it, on dry land, clear of summit marks; it fades when it cannot.
- Zoom: 0.6x to 6x about the cursor, eased over about 0.12 s. Past the sheet's edge the planet shows (see Globe); the egg keeps a paper margin and a double neat line there. The view may run half a sheet past the edge. The brush does not work outside the sheet; the view starts at zoom 1 on every load.
- Globe: zoom runs on down to 0.15x. Off the egg the globe lies under the sheet at every zoom, so past the sheet's edge the planet shows, not paper. The ink layer (rivers, labels, summit and lake marks, brush ring) follows the flat image and fades with the sheet from 0.6x to 0.5x. A map with a turn has no ink; the ink fades back in over about 0.2 s once the turn is gone.
  - Two true images: the globe image is an orthographic sphere with its own disc centre and turn; its radius comes from the zoom, so the sheet's patch on it is about the flat sheet's size. The flat image is the sheet's own lon and lat grid with its own turn (zero on a settled map). Neither image bends at any zoom. From 0.6x down to 0.5x they crossfade, eased (smoothstep); under 0.5x only the globe image shows.
  - Layers: the globe pass draws first and fills the stage: the globe image, the planet on the flat image's grid, or the crossfade of the two. The sheet draws over it with alpha, on the flat image's grid, and fades with the crossfade. The sheet melts into the planet over its last 6 percent (about 31 cells), along a ragged line, colours and contour lines alike. Where the sheet's solid part fills the stage the globe pass is skipped.
  - Look: the globe image keeps its own tints and light. The planet on the flat image's grid takes a light copy of the map's look: the colour for each map mode (geology as plain height bands), the sheet's hill shade and light, contour lines and the shore line. It has no depth lines, bare sea floor or water-lines.
  - The sheet is one patch of the planet, 0.55 rad from its middle to its edge, which melts into the planet along a ragged line. Noise makes the far continents. Around a sheet whose edge does not match the planet (a land from the qa `seed` hook) they are kept off its sea, so it melts into the sea.
  - Detail: a sheet cut from the planet (`worldgen.js`) takes its ridges, hills, sea-floor swell and rock grain from 3D noise of the planet point, not of the sheet cell. Two sheets agree where they overlap.
  - Planet grid: the worker bakes the planet's height (base and detail, `bakePlanet`) on a lon and lat grid once per planet seed: 256 x 128 first (about 0.1 s), then 1024 x 512 (about 1.3 s). It posts the grid as half floats. The globe samples it as a texture that wraps in longitude; it runs no noise loops, so it links fast. Until the first grid lands the planet is open sea. One texel is about 3 cells, so the planet past the sheet's edge is softer than the map. The stored sheets are laid into the grid (see Store).
  - Store: the planet keeps every sheet the user made or edited. A sheet with edits, made by New, or the first land, goes to the store when a cut for another front is asked for, and again when the new sheet replaces it if it changed since. The store holds its frame, its heights (32-bit), its rock grain (one byte a cell) and its sea level; about 1.3 MB a sheet, held twice (page and worker). At most 24 sheets; past that the sheet used least recently drops. A stored sheet at the same spot (middles within 6 cells) gives way to the newer one; New drops the stored sheet at its spot.
    - Globe: the worker lays each stored sheet into its copy of the planet grid, resampled to lon and lat and eased in over the sheet's last 6 percent, oldest first, and posts the changed rows (about 0.5 MB, about 30 ms in the worker). So stored land shows when zoomed out.
    - Cut: a cut whose area overlaps stored sheets reads their heights and rock (bilinear in each stored sheet's own frame, eased in over its last 6 percent) after the drain, so a dug pit keeps its water. Where a stored sheet's weight is full the cut matches it to about 1 mm. A front whose middle is within 6 cells of a stored sheet's middle takes that sheet back whole, in its own frame, at its sea level; the worker fills its lakes again, so they are the same lakes.
  - Re-roll: while the globe is the main view (cover over half, off the egg), the bar's New action gives way to Re-roll, with a die glyph; N re-rolls there. Re-roll picks a new planet seed. Each seed shifts every planet noise lookup (base, detail and rock grain) by a fixed offset, and sets the coast level so about 28 percent of the planet is land; seed 0 is the first planet. The store empties, the worker bakes the small grid, cuts a sheet for the front (it lands at once), then bakes the full grid. The same seed gives the same planet.
  - Turn: a drag turns the globe and lets it spin down over about 0.6 s; no tool works on it. The flat image takes the globe's turn as it goes, its middle under the disc's centre. Any wheel, key or pinch zoom stops the spin at once.
  - Wheel: the wheel (and the plus and minus keys) zooms about the cursor from 0.15x to 6x. Each image scales about the cursor; no turn changes while the zoom eases, so nothing turns, bends or wobbles. A hidden image first takes the visible image's spot under the cursor, so the planet spot there sits under the cursor in both images (within 0.0001 px in the node check). On the plain globe the flat image then faces the globe spot that reaches the stage's middle at 0.6x; on the flat map the globe takes the flat image's turn. Off the disc the zoom goes about the disc's centre. The globe does not re-centre: a zoom out about a corner leaves the disc there. A pan on the plain globe turns it, so the spot under the finger follows the finger; elsewhere a pan or pinch moves and scales both images as one.
  - Front: while the globe shows (or a zoom in passes it on the way to the map), a worker cuts a new sheet for the flat image's front, as soon as that front is more than 0.02 rad from the sheet's middle. The worker fills its lakes too. The zoom never waits: until the sheet lands the flat image faces the front and the planet shows there. The planet frame absorbs the turn (`frontIn`), so neither image moves when a sheet lands, and the flat image has no turn left; its terrain fades in over about a third of a second. A sheet that does not match the old one (the old one has edits or was not cut from the planet) lands only while the globe covers the old one or the old one is out of view; back on the map with the old one in view, it is dropped and the old sheet stays.
  - Stream: on the flat map, once the stage's middle is a quarter of a sheet from the sheet's middle, the worker cuts a sheet round it. It lands with the image held still; the cells the old sheet had stay, the new ones fade in. Labels and peaks move to their new cells. The map is left with a turn, and no turn eases: the settle sets the turn to zero at once, so the map takes the new sheet's grid. The two grids agree at the cursor of a zoom in progress, or else at the stage's middle. The turned image lies over the map and fades out over 0.25 s; neither moves. A stream to the east or west is a plain shift of the grid, so the two images are the same. A stream to the north or south is not: in the node check a diagonal stream at 1x put the stage's corners 55 to 104 px apart for that moment. The settle also takes any other turn left on the flat map with no cut in flight (a dropped cut, a stored sheet's own frame) to zero. Only a sheet cut from the planet with no edits streams; a brush, meteor, lava, Drain or New marks it edited. An edited sheet stays, and the planet shows past its edge.
  - New: off the egg New keeps the planet and the turn, so the new land lands in the same spot. Its outer 12 percent eases from the designed land to the planet's own heights (with any stored sheet there laid over); the outer 4 percent is the planet, and a slow noise makes the inner line ragged. The planet runs on every second cell of the band (about 0.1 s more per New). In the band a cell takes the sign of the 7-cell mean, so the blend leaves no slivers of coast. The first land eases in the same way. Such a sheet counts as edited and goes to the store.
  - The qa hook `__ct.home(yaw, pitch)` cuts the sheet for a turn and returns a promise that ends when it lands.
  - The egg keeps the old path: its fixed sheet with a paper margin, the globe faded over it under 0.6x, its old zoom and turn-back. Its globe is the old shader in its own program, linked only when the egg shows.
- Strangereal egg: a hidden land kind (`strangereal`, not in the New tray). With no `?land=` and no `?seed=` the first land is the egg 1 time in 40; `?land=strangereal` forces it. The sheet shows the region round Osea of the Strangereal land mask (Ace Combat's fictional world, `contour/strangereal.png`, fetched only then): centre 25.3 deg E, 10.5 deg N, 0.55 rad to each edge. One fixed world relief is built once from the mask (`eggRelief` in `terrain.js`): lowlands rise gently inland, soft blurred mountain belts add up to about 1,000 m on some lands, and the sea falls from a shelf at -60 m to a floor near -400 m. The sheet blurs and warps the mask for a soft coast, takes its heights from the relief and adds ridged noise inside the belts for peaks to about 1,700 m. The globe reads the same relief from the mask texture (land in R, metres in G) and adds fine crags, so coasts and ranges line up. N after the egg makes a normal land of the tray's kind. While it shows, the ink layer reads "Strangereal, the world of Ace Combat. A fan tribute; (c) Bandai Namco Entertainment." bottom left above the bar. A fan tribute; credit in `CREDITS.md`.
- Sea level: the sea surface is `seaLevel` in metres, 0 at the start. The sea floods the cells below it that it reaches from the edges. The fill worker takes the level too: edge seeds start at the higher of the ground and the level, and a river ends where it meets the sea at that level.
- Drain: eases the level from 0 to -430 m (10 m under the deepest floor) over 6 s (smoothstep); a second press eases it back to 0. The shore is flooded again every fourth frame and new lakes are asked for twice a second. Bare sea floor shows as damp dark grey-brown with a faint fixed salt speckle. While the level is not 0 a plate reads "Sea level -1,230 m" at the bottom left above the bar. New land resets the level to 0 at once.
- Meteor: a tap with the Meteor tool makes one impact at the press cell; there is no hold or drag effect. The crater radius is 4 + 22 x Brush cells (0.16 to 1.04 km). The crater is cut into the land (offsets add to the heights, so a crater in the sea leaves a seamount ring).
- Lava: a hold with the Lava tool pours melt from a vent at the press, 20 + 60 x Brush metres a second at its centre. Each cell holds a thickness and a heat. Hot melt above its yield runs eight ways to lower surfaces; cool melt stiffens. Heat falls slowly on land and fast in water. Cold melt turns to rock in the height grid, so flows build cones and new land. The flow runs at 60 sub-steps a second, eight at most a frame, only inside the box that holds lava. Freezing asks for new lakes at most twice a second (`contour/lava.js`).
  - Bowl: depth 9 m a cell of radius (about 90 m at r = 10), parabolic; over r = 14 the floor goes flat and a central peak, 0.3 of the depth high, 0.15 r wide, stands in it.
  - Rim: 0.25 of the depth high, falling off over 0.6 r outside; three lobes of 6 to 10 per turn bend the rim out of a circle. The seed differs per impact.
  - Ejecta: 7 to 11 thin rays out to 2.5 r, 4 m high, fading outward.
  - The crater grows over 0.5 s (ease out); one thin brown shock ring spreads to 3 r over 0.6 s. Then a fill is asked for, so the crater may become a lake.
- New: a seeded land morphs in from the old one over 1.5 s; its lakes fill as it settles. The first land is seed 77, a coast (`?land=continent` and `?seed=` change it).
- Land kinds (`generate(seed, kind)`): Coast is a shore across the sheet with hills on one side. Continent is one landmass with warped bays and capes, one or two mountain ranges (to about 1,800 m), a shelf to -60 m, then a drop to -420 m at the edges. Archipelago is a chain of 5 to 9 islands on a warped arc, the three largest with peaks, some linked by a shallow shelf. Open sea has no land: a floor near -180 m with a soft swell and a few troughs, for building your own.

## Direction

- Flat, top down: a survey sheet in the Swiss manner. A tilted camera hides the lines on the far slopes.
- Lava: molten melt glows orange to yellow by the vent. A dark crust forms as it cools, with glowing cracks in plates about five cells wide. Streams hide under it.
- Hypsometric tints: pale blue shallows to deep blue, then green lowland, yellow-green, tan, brown and pale peaks.
- Hill shading from the north-west: warm cream on lit slopes, cool blue-grey in shade, more contrast on high ground.
- Brown contours; thin lines fade where they crowd closer than 2 px. Land contours stop at the water.
- Heights stand on the index lines in the contour brown, with a gap cut in the line. Their tops face uphill, unless that turns them past upright.
- Water, sea and lakes alike: tinted by depth, a dark blue shoreline, faint depth lines every 50 m, three water-lines that follow the shore.
- New sea water shows a pale front that clears in about half a second.
- A rising lake shows a pale band at its advancing shore and a lighter skin, both gone once it is full.
- A full lake shows its level in blue italic over its deepest point.
- Rivers and streams are blue lines, as wide as their flow (log scale, 0.45 px to 3.4 px), hidden where they run under water. Every path wanders a little; flat runs wander most.
- Where a river or stream of 520 cells or more meets the sea, a pale fan of silt spreads off its mouth.
- Summit marks: a dark triangle and the height, with a gap cut in the lines under them.
- The height grid draws as a cubic B-spline, so the lines stay smooth.
- The brush ring shows under a mouse: a solid ring and a cross to raise, a dashed ring and a bar to dig, a dotted ring and a dot to smooth.
- After a size change the ring shows for 1.4 s with its reach, 2 sigma, in km over its top.
- Map colourings: one bar action with a tray (Elevation, Bathymetric, Slope, Geology), or the M key. Hill shade, contours, water-lines and label gaps stay in every one. The colour lists live in `render.js` and feed both the shader and the legend.
  - Elevation: the hypsometric tints above, the default.
  - Bathymetric: a nautical chart. Land a flat pale buff under half the hill shade, land contours at 60 percent. The sea in flat 50 m bands, white-blue at 0 to 10 m down to deep blue; depth lines twice as strong.
  - Slope: the angle from the grid (atan of the fall over 40 m). Pale green under 5 degrees, then yellow-green, yellow, orange, red to purple over 45, edges softened by about a degree, half hill shade. The sea is grey-blue.
  - Geology: units from the height warped by a 3-octave noise (up to 140 m), a new unit every 260 m, six muted colours in turn. Low flat land is alluvium. Dark boundary lines about 1 px. The sea as in Elevation.
  - Not Elevation: a legend box stands at the top left (Depth, Slope or Rock).

## Controls

Bar v3, from the `bar` spec in `initPage()`.

| Slot | Holds |
|---|---|
| Choice | A tray of tools in two groups. Shape: Raise (R), Dig (D), Smooth (S). Forbidden: Meteor (X), Lava (L), Drain (O). Drain is a one-shot: it empties the oceans (a second pick fills them) and the tray keeps the old tool |
| Action | New (N): makes a land of the current kind; the button opens a tray to pick Coast, Continent, Archipelago or Open sea, and a pick makes that land at once (the kind is saved). On the globe (off the egg) New hides and Re-roll (a die glyph, N) shows in its place: a new planet. Map (M): the button opens a tray with Elevation, Bathymetric, Slope and Geology; M steps to the next; the pick persists |
| Slider | Brush: the hill's width. `[` and `]` step it by a tenth; the ring shows its reach in km for a moment |
| Stage | Hold: raise a hill. Drag: a ridge. Right button or Alt: dig. With Meteor, a tap drops one; the ring shows the crater. With Lava, a hold pours from a vent. |
| Wheel | Zoom in and out about the cursor |
| Middle-drag, or Space and drag | Pan the map. Two fingers pan and pinch-zoom on touch |
| 0, plus, minus | Reset the view; zoom by 1.25 about the stage centre |

## Sound

Muted by default.

- A soft knock when the press lands.
- Earth: brown noise through a low-pass that opens with the land's rate under the brush. Digging is brighter and grittier.
- Smooth: a soft rasp, like a hand brushing sand.
- A pencil tick for each contour that passes under the brush, pitched by its height on a minor pentatonic; index lines tick an octave lower.
- A splash and bubbles when the land breaks the surface or the sea pours into a cut.
- A wash that follows the length of the sea's flood front.
- A trickle while lakes rise, louder with the climb; a light babble while a river runs out.
- A small high pip when a new summit mark lands, pitched by its height.
- New: paper slides across the desk, then a low settle.
- Meteor: a deep thump that falls in pitch, a short burst of low-passed noise and a low rumble; bigger craters thump lower and longer. In the sea the splash plays too.
- Lava: a low roar while melt pours or runs, and a hiss where it meets water.
- Drain: a long low wash while the level moves; its pitch falls as the sea falls and climbs as it returns.

## Frame loop

- Lively while a press is down, the land settles, the flood runs, a lake rises or drains, a river grows, a morph runs, the sea level moves, an impact grows or its ring spreads, a fill is asked for, or labels and marks ease.
- No ambient motion. The loop stops when all of them stop.
- Hidden: the loop stops at once.
- Reduced motion: the flood and the lakes fill at once, rivers run at once, labels and marks jump, the brush is softer, New swaps at once, a meteor cuts its full crater with no ring, Drain jumps to the new level.

## Files

| File | Holds |
|---|---|
| `contour/index.html` | The page |
| `contour/main.js` | Bar, view, brush, frame loop, pointer, ink layer |
| `contour/terrain.js` | Height grid, generator, brush, smoothing, craters, sea level and flood |
| `contour/fill.js` | Lakes and rivers: priority flood, also a module worker |
| `contour/worldgen.js` | Worker: bakes the planet grid, keeps the stored sheets, lays them into the grid and into each cut, fills the lakes |
| `contour/water.js` | Lake levels, the fill and the drain, rivers |
| `contour/summits.js` | Summit marks |
| `contour/lava.js` | Lava: the vent, the flow, cooling and freezing |
| `contour/labels.js` | Height labels on the index lines |
| `contour/render.js` | The sheet and globe shaders |
| `contour/strangereal.png` | Strangereal land mask, 1024 x 624, from a fan world map; fan tribute |
| `contour/sound.js` | Web Audio |
| `shared/stills/contour.webp` | The menu's hover still |
| `docs/qa/contour/` | QA captures |

- Cache: every local module path carries `?v=<stamp>`, the same stamp in every file and in `index.html`. Bump it with each pushed change, or the live site serves old files for up to 10 minutes.
