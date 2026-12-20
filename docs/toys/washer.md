# Pressure washer (`washer/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None (Tom sets it) |
| Motto | The line between before and after is addictive. |
| Shelf | Lab, tag "Stimming Lab" |
| Stage | None |
| Series | None |
| Accent | `linear-gradient(100deg, oklch(0.7 0.13 135), oklch(0.78 0.15 48))` (proposal) |
| Sound | Yes |
| Legacy build | No |
| Signed off | No |
<!-- /gen:identity -->

## Idea

A filthy floor fills the stage, seen from above under a low evening sun. Hold and drag to spray: the fan jet cuts a crisp, clean stripe through years of grime, and the muddy water runs off down the floor.
The clean stone shows wet and glossy, then dries back to its true colour. Each floor hides a picture under the dirt: a compass rose or a diamond of dark bricks in the patio, a burnt treasure map, a tiled octopus, a Roman "beware of the dog" mosaic, a teapot on a round vinyl inlay in a 1950s kitchen, a sea turtle painted on a tropical boardwalk, a shuffleboard court painted on a 1950s seaside boardwalk (the scoring triangle with 10, 8, 7 and "10 OFF"), a bronze compass-star medallion ("CITY OF STIMMING" round the rim) set into modern city paving under black chewing gum, a carved ledger stone (a grave slab with a skull, hourglass, shield or ship, and Dutch carved text, sometimes with brass letters or a brass plate) in an old church floor of worn marble and limestone, and a round medallion (a sun with a face, a ship on waves, or a pelican feeding her young) leaded into a stained-glass window lit from behind, where the colour glows only as the soot comes off, and a painted panel (a peacock on a balustrade, a bowl of fruit, or a galley with dolphins) in an old fresco wall, where the pigment brightens as soot, whitewash and salt come off.

## Controls

<!-- gen:bar -->
Bar: v2 (`washer/index.html:108`).

| Slot | Holds |
|---|---|
| Top left (choice) | `Surface`: Patio (1), Boat deck (2), Pool (3), Mosaic (4). With `?dev` it is a ribbon tray of eleven that adds Kitchen floor (5), Tropical boardwalk (6), 1950s boardwalk (7), Sidewalk (8), Church floor (9), Stained glass and Fresco (no number key: keys 1 to 9 are taken). Each has ten variants (`rot`, 0 to 9): picking the open surface again, or Reset, turns to the next one |
| Bottom left (actions) | `Head` (H): a ribbon tray of six spray heads, Fan (default), Oval, Chevron, Dot, Turbo, Surface cleaner; `Reset` (R): the next variant of the floor starts clean and the grime grows back in 2.4 s |
| Bottom right (slider) | `Width`, 0 to 1, default 0.6: the size of every head, from a narrow jet to a wide one |
| Key strip | hold + drag spray; h head; r reset; 1-4 surface (1-9 with `?dev`) |
| Settings | Quality |
| Dev (`?dev`) | `Exposure`, `Bloom`, `Mist`, `Jet power`, `Drying`, `Sun turn` (-180 to 180 degrees round the vertical, to hunt for glints; the deck's rail and gull shadows follow) (all persist) ; `?dev&clean` starts every surface with no grime |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Press and hold | Sprays in place: the spot comes fully clean |
| Drag | The fan lies across the stroke and cuts one stripe; a fast stroke leaves a faint stripe, a slow one a clean stripe |
| Keys | H opens the head tray; R resets; 1 to 9 pick the surface (again for the next variant) |
| Wheel during a stroke | Scroll up for a closer, harder jet or down for a broader wash. The distance stays until reload. |
| Pen | Pressure controls the pump output. |

Head and Surface size to their own contents. A local `--v5-h` override keeps the shared tray minimum from growing on each switch.

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Tier | Raw WebGL2 (GLSL) |
| Libraries | None imported (the importmap is carried word for word) |
| Importmap | Word for word |
<!-- /gen:stack -->

The floor is flat and seen from above, so every pass is a full-screen triangle over a texture. No camera or scene graph is needed (`docs/stack.md`, tier 3).

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `whenVisible`, `reduced`, `onReducedChange`, `audioKit`, `linFit`, `css`, `stage`, `pageReady` |
| `shared/detail.js` | `detail` |
| `shared/glow.js` | `bloomChain`, `glowDetail` |
| `shared/output.js` | `OUTPUT` |
| `shared/grade.js` | `GRADE` |
| `shared/intro.js` | `intro` |
<!-- /gen:shared -->

Drift: none known. The noise helpers are the same local copy every raw WebGL2 toy carries.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 2983 | The page: CSS, markup, vignette, one module script |
<!-- /gen:files -->

`washer/lance.js` handles pressure, nozzle height, recoil, loose leaves and merging streams.

## Render pipeline

Passes in frame order. A frame runs only while the jet sprays, the grime regrows or water runs and dries.

| Pass | Target | Shader | Does |
|---|---|---|---|
| Bake (once per surface and size) | Two RGBA16F maps at sim size (MRT) | `BAKE_FS` | Floor albedo and gloss; height, porosity, joint, metal. Mipmaps on map 1 |
| Grime (once, or each frame while regrowing) | Dirt ping-pong, RGBA16F | `DIRT_FS` | Film, crust, film tint, crust kind. Mode 0 fresh, 1 carry to a new size, 2 regrow |
| Water | Water ping-pong, RGBA16F, a third of CSS size | `WATER_FS` | Depth and mud advect (semi-Lagrangian) downhill, into joints and away from the jet; a blur evens piles out without adding water; grime seals the ground, bare stone drinks; the ground's wetness dries |
| Stamp | Dirt ping-pong, scissored to the swept box, then blitted back | `STAMP_FS` | The jet's dwell over the frame (up to 40 substeps) removes film and crust |
| Mist | Mist ping-pong, R16F, an eighth of CSS size | `MIST_FS` | Spray hangs, drifts on the breeze, thins |
| Rivulets | Water map, additive points | `RIV_VS`, `RIV_FS` | Up to 40 muddy rivulet heads run downhill from the jet and pour water and mud into the water map; the water pass keeps their trails and dries them |
| Shade | HDR, RGBA16F, canvas size | `SHADE_FS` | Grime over floor, wet darkening, sun and sky reflection (GGX), mud, foam, the jet line, mist scatter |
| Leaves and droplets | HDR, blended points | `DROP_VS`, `DROP_FS` | Loose leaves slide and spin away from the jet. Up to 600 additive drops fly in short arcs. |
| Bloom | `bloomChain` | `shared/glow.js` | Glare off wet stone, foam and drops |
| Composite | Screen | `COMP_FS` | Vignette, grain (`GRADE`), film curve and dither (`OUTPUT`) |

The patio's grime follows the place: the far edge of the view lies in a wall's shade, with green-black algae and moss there and brown dust in the sun; a worn foot path; an eaves drip line of splash spots (crust 0.9); moss in the joints; weed tufts; tannin leaf prints in the film. Loose leaves lie on the patio, pool, sidewalk and tropical boardwalk. The patio's centrepiece is a compass rose (`compass`), drawn on about half of the floors (`pieceShow`, rolled at each pick or reset; dev `?compass` forces it): a sixteen-point rose of faceted slate, rust stone and limestone on a veined field, cut slate degree ticks, a brass band and brass letters on a slate ring. The bake gives each stone its own tilt, tone and veins from a key in its colour; the brass is satin and tarnished, so the low sun gives no glare. With no compass, a diamond of dark bricks lies off centre instead (`uPiece` tells the bake which). The picture under each other floor is drawn once with Canvas 2D into a 2048 by 1024 texture: colour in the left half; joints (R), mask (G) and brass or burn (B) in the right half.

The deck's grime follows the place too. The sun silvers the teak plank by plank and in broad patches, greying the soft grain first; honey planks show between grey ones. A faint worn path runs fore and aft down the centre. Mildew (0.9) draws thin dark lines along the seams and butt joints, thicker toward the side rail, where the strip stays damp; green algae (0.1) shows only where the damp is deepest. The plank layout is `DECK_LAY` (`plankAt`), shared by the bake and the grime. Each rail post foot weeps a rust streak inboard (film tint, `uFilm[1]`), salt crust lines (0.5) run along the rail foot, and a few dried spray rings lie in the open. `DIRT_FS` takes the rail frame from `boat.f` (`uRailF`, `uRailR`). The view is yawed, so the rail foot shows only at the lower left.

The pool's grime follows the drain-down: the floor's level falls toward the deep end at low y. Green algae film thickens there and in the grout; the shallow end carries chalky scale (film tint, `uFilm[1]`); a few faint, broken tide lines follow the level's contours; dried sludge (0.9), cracked into plates, fills the deep end; black algae (0.1, slow to strip) roots in clusters between the two; loose leaves gather where the water went.

The sidewalk (kind 7) works in a frame turned to its kerb (`SIDEWALK_LAY`, `tk()`): the variant sets slab size and bond, a tactile strip (blister or bars, yellow or grey), the kerb side, an iron cover or tree grate, and a poured-panel layout (variant 5) or a setts strip (variant 8). The medallion is bronze: its B channel makes it metal, its R lines hold grime. Grime crust kinds: 0.1 gum (stubborn), 0.5 coffee, rust and oil stains, 0.9 joint dirt and algae.

The church floor (kind 8) has ten variants: black and white marble checker, diagonal checker, limestone ashlar, bluestone with a limestone border, cabochon (octagons and small black squares), crypt (rough brick and stone), choir (encaustic tiles), an aisle of ledger stones, a labyrinth inlay round a small centre stone, and a mixed floor. `flagsOf` gives each pattern its edge distance, flag id, colour and stone type. The picture is a carved ledger stone at the centre: its border, emblem and text go in the R channel (grime packs in), and brass letters or a brass plate go in B on some variants. A worn hollow and polish run down the aisle (`pm`). Grime crust kinds: 0.1 damp and mould (drawn as moss), 0.5 candle wax (stubborn), 0.9 salt bloom.

The stained glass window (kind 9) lies face-on and is lit from behind. It has ten variants: a rose-window segment, quarries with coloured roundels, a medallion window, a grisaille window (painted leaves), a Tiffany landscape, an Art Nouveau lily, dalle de verre (glass chunks in wide concrete joints), heraldic shields, a Jesse-style vine scroll, and a starry blue field. Each variant sets the lead distance, the piece id, the glass colour and the paint; lead came is 7 mm, and iron saddle bars cross every 30 to 40 cm (`barSp`, shared by the bake and the grime). The picture is a round medallion at the centre, drawn in glass pieces: its lead goes in the R channel, the mask in G and painted face and feather lines in B; the variant sets the scene (sun, ship or pelican) and the palette. The bake stores how much light a pixel passes in the metal slot (map 1, alpha): glass 1, lead, bars and paint 0. `SURF.glass.lit` sets `uBack`; the shade pass then reads that slot as transmission, not metal, and adds the glass colour times a warm back-light, scaled by how clean the pixel is. Front-lit diffuse drops by up to 70 percent on clean glass; dirt lights as on any floor. Grime crust kinds: 0.1 algae and lichen at the base, 0.5 calcium streaks from the bars and spider webs, 0.9 bird droppings. The film is darkest at the bottom and along the lead.

The fresco wall (kind 10) lies face-on: lime plaster (intonaco) with the painting bound into it. It has ten variants that set the decorative scheme, not the picture: Pompeian red panels between black bands, a blue starry vault, a faux marble dado under a painted frieze, grotesque borders, trompe-l'oeil coffering, a garden with painted trees and birds, a sinopia (red-earth underdrawing only), a Cosmatesque border, a faded ochre and green scroll, and a heavily damaged wall. `fzPaint` draws the scheme outside the picture; `fresco` adds the plaster. The paint is matte and uneven (hand-trowelled), with giornata seams (`vor` patches, stretched wide), fine craquelure, losses where the plaster flaked down to the rough arriccio layer (warm grey-brown, a paler lip at the edge), and old nail holes. The picture is a painted panel in a frame, drawn in soft strokes with a dark earth outline by `frescoPic(g, data, rot)`: a peacock on a balustrade with a vine, a bowl of fruit, or a galley with dolphins (`rot % 3`; the variant sets the palette; no figures). The mask goes in G and faint day seams in R. Grime crust kinds: 0.1 damp (green, from the foot, drawn as moss), 0.5 old whitewash patches (moderate `kr`), 0.9 salt bloom. The film is soot, thickest at the top, with brown tide-marked water streaks running down from the top and grey dust. In real life nobody pressure-washes a fresco: the toy is a fantasy restoration.

### Uniforms

`SHADE_FS`, the ones a person tunes:

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `uL` | vec3 | Sun direction; set so the glare lands on the upper left of the floor | Elevation about 25 to 28 degrees |
| `uEye` | vec3 | The eye, 1.1 m past the bottom edge, 1.75 m up | Per layout |
| `uSun`, `uSky0`, `uSky1` | vec3 | Sun colour (times 2.4), horizon and zenith | OKLCH through `linFit` |
| `uFilm[2]`, `uCrust[3]`, `uMud` | vec3 | The grime palette of the surface | Per surface in `SURF` |
| `uMistK` | float | Mist strength | Dev `Mist`, 1 |
| `uMoss` | float | 1 shades crust kind 0.1 as moss; 0 keeps it a hard crust (`SURF.moss: false`: the deck's algae, the pool's black algae, the 1950s boardwalk's and the sidewalk's gum) | Per surface, 1 |
| `uBack` | float | 1 reads the metal slot as transmission and adds back-light through clean glass; 0 keeps metal (`SURF.glass.lit`, the stained glass only) | Per surface, 0 |
| `uPom` | float | Relief depth in metres: parallax on the baked height, sun shadow from it, and normals from central differences; 0 keeps the old flat relief (`SURF.pom`, the patio only) | Per surface, 0; patio 0.008, deck 0.003, pool 0.003 |
| `uBoatOn`, `uBoatF`, `uBoatL`, `uBoatR`, `uBoatG` | from `shared/gobo-boat.js` | The boat's rail and gull shadows on the deck (`SURF.boat`), swayed by the swell; they move only while the toy runs a frame, and hold still under reduced motion. The side rail runs fore and aft with the planks, on the screen's left; the deck's sun (`deckSun`) comes over that rail, about 35 degrees up. Now and then a gull over the view drops a splat into the dirt (`gullDrops`, `SPLAT_FS`: white crust 0.5 with a dark core 0.9). Dev `?gull` holds one gull in view and drops every 3 s. The deck and the pool each have their own clear-day sun and sky (`SURF.light`, `lightOf`); the pool's glass tiles lie in soft drifts of one blend, and each tile sits a little off level, so the sun glints tile by tile; its planks are 100 to 130 mm | Deck only |

`COMP_FS`: `uExpo` (Dev `Exposure`, 1), `uBloomK` (Dev `Bloom`, 0.5).

The jet (`JET` block): base fan half-length `0.012 + 0.15 * fan^1.25` m. The nozzle height and rising pressure set the spread. `uPump` carries the rotor angle, angle swept this frame and cutting force. `EROSION` drives both the grime stamp and the mud it lifts. The crust shields the film. Soaking weakens the crust; joints protect it. Rivulets join and carry their combined mud. Glass and fresco drain faster than floors.

Heads (`headI` in the `JET` block, `uHead`; the CPU twin is `fanJS`). The footprint shapes below use `hl`, the half-length from Width, and `sig`, the across width. Each head scales the film rate (`HEAD_RATE`), capped at `1500 * Jet power`. The remembered pick lives in `stimming.washer.head`. The teaser stripe is always a fan.

| Head | Footprint | Rate |
|---|---|---|
| Fan | The line: hard core, soft fringe, gaussian across | 1.14 |
| Oval | Ellipse, `hl` across the stroke by `0.4 * hl` along it, smooth falloff from the middle | 1.24 |
| Chevron | A V: distance to the path from end to apex to end, apex `0.6 * hl` to one side, the fan's tip fade | 1.03 |
| Dot | Gaussian spot of radius `0.006 + 0.02 * Width` m | 2.2 |
| Turbo | A concentrated jet spins around a ring of radius `0.6 * hl` | 1.72 |
| Surface cleaner | Two opposed jets sweep a disc with a soft rim from `0.76 * hl` | 0.7 |

The fan lies across the stroke (angles doubled, so a line has no head); its ends keep their order between frames, so a frame never sweeps a bow-tie. A slow stroke cuts clean; a fast flick leaves a faint stripe.

## Sound

| | |
|---|---|
| Graph | `audioKit()` |
| Engine | Raw Web Audio |
| Voices | Jet: motor (saw and square through a resonant lowpass, throbbed by a 23 Hz pump), hiss (highpassed noise), roar (bandpassed noise; speed brightens it, grime lowers it), rumble (lowpassed noise). Grit: short bursts as crust breaks. Release: run-off trickle and drops. Reset: a slow swell. Surface: a thud. Floor all clean: a four-note chime |
| Sleep | `kit.rest` once the loop stops |

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail({ maxDpr: 2, budget: 2.4e6 })`; sim maps follow the level: High up to 2x and 3.6 M texels, Standard 1.5x and 2 M, Low 1x and 1 M |
| Slow-frame step | `detail()`; the level change remakes the maps and carries the grime |
| Idle | The loop stops 12 s after the last spray (water and mist go by 5 s, then frames drop to about 15 a second while the ground dries) |
| Reduced motion | No drops, no water flow, no mist drift; Reset regrows at once |
| Measured | 2026-11-15, this Mac, High quality, 1280 by 800 (canvas 2496 by 1504, maps 2444 by 1473): 4.6 ms a frame while spraying, 4.3 ms while water runs. The first frame waits on the font for at most 0.9 s. Not measured on a phone |

## State and storage

| Key | Holds |
|---|---|
| `stimming.washer.sound` | Sound on or off |
| `stimming.washer.head` | The spray head |
| `stimming.washer.rot` | JSON object, surface to variant 0 to 9; each surface keeps its own |
| `stimming.washer.expo`, `.bloom`, `.mist`, `.power`, `.dry` | Dev rows |
| `stimming.quality` | Site quality (shared) |

## Tests and QA

`node --test tests/washer-lance.test.mjs` checks pressure, coverage, leaf contact and runoff mixing.

Checks for a change: a clean console on load and after each control; a stroke cuts a stripe; muddy water runs off and the ground dries; each surface shows its picture when fully cleaned; 1280 px, 375 by 812 and 812 by 375 hold (corners measured, no overlap, no sideways scroll).

## Known issues

- The gesture gate for sound was not checked: the test browser lets audio start without a gesture.

## Legacy build

None.

## History

| | |
|---|---|
| Epic | `stimming-gkku` (feature) |
| Plans | None |
| Version | None |
