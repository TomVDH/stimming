<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
A section marked (gen) comes from toys.json, series.json or the page source.
-->

# Deep Field (`deepfield/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | Heelal |
| Motto | Every smudge is a city of suns. |
| Shelf | Main, number 99, alpha, toy version 1.5 (Tom, 2026-12-07); on Slate |
| Stage | Alpha (Tom, 2026-12-07) |
| Series | Out there (`outthere`, Tom, 2026-12-06) |
| Accent | `oklch(0.82 0.08 75)`, bulge gold |
| Sound | The space rumble from Star Chart; muted by default |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

The space band's UI, toy by toy: `docs/reference/catalog-ui.md`. Deep Field draws no planet (`docs/reference/bodies.md`).

## Idea

A catalog of galaxies and larger, stranger things, seen from Earth. Star Chart's sister in the Out there band.
A hand zooms from x32 down to one stretch of a spiral arm, tilts the object, and steps through the objects.
The MVP holds three: the Milky Way, the Sombrero and the cosmic web. The Pinwheel (M101), Andromeda (M31), M87, IC 1101, Hoag's Object and the Cartwheel are the first of the next ten (`stimming-nps0`). 3C 273 is skipped: Star Chart has it (Tom, 2026-12-06).

## Rules

- The plan is `docs/plans/deepfield.md`. Its decisions are Tom's.
- Not Galaxy: no trails, no afterimage pass, dust absorbs, colours from real star populations, no wall-to-wall neon.
- A toy never imports from another toy. Copied craft carries a K mark that names its source.
- Every galaxy's look ports Star Chart's 3C 273 volumetric craft to TSL (Tom, 2026-12-06).
- A guide image needs Tom's yes per file, its licence and a `CREDITS.md` row.
- WGSL `pow()` of a negative base is NaN, and the bloom spreads it. Square signed values with `x * x`; clamp a base to 0 before `pow()`.
- `sstep()` takes edges in either order; WGSL leaves a reversed `smoothstep()` undefined.

## Direction

- Each article matches Star Chart's length and plain voice (Tom, 2026-12-07).
- Each view past the web's full view has a short card (Tom, 2026-12-07): the edge, the mirrors and each threshold. It plays 2 s after the zoom rests there. A name, a type line, an idea and a source line, from the idea's Wikipedia article (`SHORT` in `src/facts.ts`). It has no article, so its I hint is off.
- Each object has its own colour, from its look (`src/ui/tint.ts`). The bar, the card, the article and the photo dither take it, as in Star Chart (Tom, 2026-12-07).
- The other galaxies open at their tilt as seen from Earth. The Milky Way opens from an imagined viewpoint 30° off its pole. The long lens follows the Sun's neighbourhood on the inner side of the Local (Orion) Arm.
- Every visit opens at x32 and glides in to the full view, after the intro.
- Turn is the galaxy's own spin on a flat rotation curve. The arm pattern turns rigid; stars and dust flow through it and never wind up.
- The cosmic web fills all space in 3D, out to the edge of the observable universe (14.3 Gpc). Its matter grows as real structure grows: a random density field with a cold dark matter spectrum moves a grid of particles (the Zel'dovich step), so they meet in sheets, threads and knots with lace at every scale. Particles in the voids drop out, so the voids stay dark. Each particle is a soft splat 3 Mpc across, so the strands read as violet smoke; dense knots turn warm white, and a few galaxies show a sharp core. Only 450 Mpc of depth shows, fading to black; deeper, the threads stack into grey. A pull-back flies backward through it: near strands stream past the eye. Far galaxies redden. Near x16 the eye flies out through the edge in a wash of first light; the ball's foam and skin fade in once the ball nearly fits the frame, so no flat face fills the screen.
- Easter egg (Tom, 2026-12-06): past the web's x32, an interpretive view of what lies outside; a further push alludes, at random, to string universes, quantum foam or the multiverse. See the plan.
- Its first step is built: from x32 to x128 the web pulls back to the edge of what we can see. The observable universe shows as a ball, 14.3 Gpc in radius, with nothing round it.
- Its second step: from x128 to x1024 the ball repeats on every side, a hall of mirrors (a wraparound universe), each copy turned 36 degrees. The copies line up with the view, so the layers behind shrink toward the middle as in two facing mirrors.
- Its third step: from x1024 to x8192 a threshold shows, one of fifteen, picked at random; none repeats until all are seen. Built so far: the bubble multiverse (other bubbles boil round ours; a neighbour left a warm bruise) render distance (past the hall the world has not loaded: wireframes, blocks, a grid floor, a load mark), quantum foam (spacetime churns as a sheet; wells open with warm horizons, wormholes arch between them, particle pairs flash and die), the hollow universe (the hall's lattice curls into a shell round a half-lit sun, open at the poles, with auroras; the hall gives way to it), branes (our hall rides one of two rippled membranes; open strings end on the sheets, closed loops drift free; the sheets close, clap in a wall of fire, part, and the hall grows back) the firmament (the sky is a riveted steel dome under a sea, with bubbles from its seams; zoom on and the hatch swings wide, the eye flies in, and the stars are gold paint on lapis, with the sun and moon hung on chains over the waters below), inside a black hole (the hall goes dark inside a horizon and our ball freezes there, reddening; pull back and the hole is Star Chart's Gargantua, traced the same way, its shadow round the hall), the snow globe (our universe is galaxies of snow in a glass globe on a walnut base, a souvenir on a desk; now and then the desk is bumped, the globe rocks and the snow lifts and settles), cycles of aeons (behind our first light stands an older, faded universe, and older ones behind it, each fainter; the black holes of each aeon send out waves that print warm rings and hot spots on the next one's first light), the zoo (our universe floats in a labelled jar on a lab shelf, with six other model universes and a cabinet of drawers below; behind one-way glass an eye looks from jar to jar and blinks), the studio set (the hall is paint on a canvas drop on a sound stage; our ball hangs on a wire as a prop, each lamp throws its own shadow of it, and round it stand scaffolding, lamps in haze and an empty director's chair), here be dragons (the hall is the known world on an old sea chart in ink and wash, our ball the gilt roundel at its heart, the rhumb lines running out from it; past the drawn coast the sea runs to the margin, where two serpents swim; the chart lies on a ship's chart table, and a lantern swings over it in the roll) and the desk toy (our universe is one toy on this menu's Signal Dial, at six o'clock among the real toy icons; a cursor glides in, hovers, and taps it, and the readout names it; pull back and the menu is on a monitor on a desk at night, by a keyboard, a mug and a mouse that moves on its own). Clicks in the world do nothing: the zoom drives every scene.

### Milky Way reconstruction

- **Star formation.** [Reid et al. (2019), Table 2 and §3](https://doi.org/10.3847/1538-4357/ab4a11) fit spiral segments to distances from maser parallaxes and to arm tangencies. `armAt()` uses their kink radii, pitch angles and perpendicular widths for Norma, Scutum–Centaurus, Sagittarius–Carina, Local, Perseus and Outer. Width changes by 42 pc per kpc from each kink. These are six fitted segments of a proposed four-arm system. The 3 kpc feature near the bar is omitted. The map reduces star formation near the observed Sagittarius gap at β = 24°.
- **Orientation.** β is zero toward the Sun and increases with Galactic rotation. The lens uses the fit's solar radius of 8.15 kpc. The near end of the bar sits at β = 30°. The external camera tilt is a separate choice.
- **Bar and bulge.** [Wegg & Gerhard (2013)](https://arxiv.org/abs/1308.0593) measure inner red-clump density scales of 0.70, 0.44 and 0.18 kpc along the three axes. The model uses these scales in a boxy core and raises the shoulders on either side. [Wegg, Gerhard & Portail (2015)](https://doi.org/10.1093/mnras/stv745) give a bar angle of 28–33° and a half-length of 5.0 ± 0.2 kpc. The outer bar uses their 180 pc thin component and a 45 pc component near its ends. The end taper reaches half strength at 5 kpc. The blend and brightness are illustrative.
- **Where the fits end.** `fits` gives the parallax range of each segment in degrees. `spans` gives the longer arcs drawn. [Poggio et al. (2026)](https://doi.org/10.3847/1538-4357/aea55f) trace the Local Arm for at least 10 kpc. The model extends it into quadrant III with an illustrative 16° pitch. For Perseus it keeps the maser fit; young giants trace a more open spiral.
- **Far side.** The link between Outer at β = 71° and Norma at 300°, the end fades and the paths beyond the fitted ranges are reconstructions. [Xu et al. (2023)](https://doi.org/10.3847/1538-4357/acc45c) propose a different arrangement with two symmetric inner arms. The far-side connections remain uncertain.
- **Appearance.** [ESA/Gaia's face-on and edge-on reconstructions](https://www.cosmos.esa.int/web/gaia/milky-way) guide the contrast between the bar, the older disc and young clouds. [Hubble's NGC 6744](https://science.nasa.gov/missions/hubble/hubble-images-milky-ways-big-sister/) guides the colour contrast between old stars, blue associations and pink hydrogen in a similar galaxy. No image supplies texture data. The diffuse old light has an illustrative 3.18 kpc scale length. Dust filaments, the relative brightness of populations, individual clusters and their motion are illustrative. Clusters sample the same young light map as the volume. [Matched views before and after](../qa/deepfield-milky-way-qm3l.jpg).

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | None |
| Actions | `Object` (O): the object tray, a ribbon in groups. `Turn` (T): real time, ×5, ×10, ×25, ×100; a press shows the kit's turn clock for 12 s, as each card does: one base turn stands for the Milky Way's 230 million years, so ×10 reads 1 s = 2.56 million years. The cosmic web keeps no time: it shows no clock and no Turn button, and T does nothing there. `Info` (I): the card; a second I opens the article; a third I or Escape shuts it |
| Slider | None |
| How to play | Zoom, tilt, L, O, [ ], T, I |
| Settings | Performance (Tom, 2026-12-14: one group for Star Chart, Planetarium and Deep field): Look: Lively (the default) or Film (shared Film, `shared/film-tsl.ts`: 30 frames a second, frame blend, camera blur and the film finish; the toy's own grain stops; off under a probe camera). Battery saver: off by default; on, the ambient motion runs at 0.4, the drift draws at 15 frames a second and no frame rate passes 30; an old stored Motion Calm turns it on. Detail: Low, Standard (the default) or High, the pixel ratio; it replaces the site Quality row, and a stored site Quality High reads High. All stored. Then Picture, as Star Chart's group: Card backdrop (Off, the default, or Dim + blur: a dim and an 8 px blur over the stage under the card and the article, `shared/catalog/veil.ts`; stored; Tom, 2026-12-07), Camera (Off or a space probe's camera, as Planetarium's), Filter (Off or one wavelength band) |
| Dev (`?dev`) | Film: shared Film's rows, values in `FX_PRESETS.deepfield.film`. Card: Card style (Intro, Stamp, Caption), as Star Chart's; stored. Then the probe camera's and the filter's rows from `shared/probeui.js`: Spacecraft camera, then its tone, film and scan, faults and filter groups; each camera and band keeps its own values (`probe.presets`, `probe.bands`). `?dev` sets `globalThis.deepfield` for checks; `?beyond=<id>` holds one threshold; `beyond.scene(id)` gives one threshold's uniforms; `globalThis.deepfieldSound` gives the sound's state |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing yet (the taps are step 8) |
| Drag | Swivels a galaxy: up and down tips it to edge-on and past it, 90 degrees each way; sideways turns it about its own axis. It stays where it is left; a double click or a new object brings back the catalog view. The cosmic web tilts up to 18 degrees each way and eases home in about 2 s |
| Object switch | A pick, from the tray or with `[` and `]`, fades the canvas to black over 0.4 s; the object swaps at black; the light comes back over 1.1 s (the kit's `switch.ts`; Tom, 2026-12-27, after Planetarium's). A second pick in the dip goes to the new object. Reduced motion swaps at once |
| Keys | `-` and `=` zoom; L glides to the next stop; `[` and `]` step objects; O opens the tray; T steps the turn |
| Wheel, pinch, tilt | One zoom through four stops: long lens, wide, full, x32. Star Chart's followers, magnets and sticky stops. The long lens catches the way in; a fresh push goes on, up to 4 times closer. The kit's zoom rail shows over the bar while the zoom moves; a tap on it glides there. On the cosmic web x32, x128 and x1024 each catch the way out; further pushes go on to x128, x1024, then x8192 |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js WebGPU (TSL) |
| Libraries | three |
| Importmap | Word for word |
<!-- /gen:stack -->

True 3D with marched volumes and instanced points needs the WebGPU tier; three's WebGL2 backend runs it too.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `pageReady`, `stage`, `buildSteps`, `reduced`, `whenVisible`, `pixelRatio`, `audioKit`, `sound` |
| `shared/intro.js` | `intro` |
| `shared/detail.js` | `detail` |
| `shared/backend.js` | `forceGL`, `visibleDeadline` |
| `shared/space-sound.js` | `renderBed`, `echoHall`, `ease`, `zoomAt`, `LOOP` |
| `shared/film.js` | `filmClock` |
| `shared/film-tsl.js` | `makeToyFilm` |
| `shared/film-dev.js` | `filmRows` |
| `shared/probecam-tsl.js` | `makeBand`, `makeProbeCam` |
| `shared/probeui.js` | `probeRows` |
| `shared/catalog/rail.js` | `makeRail` |
| `shared/catalog/clock.js` | `makeClock` |
| `shared/catalog/switch.js` | `makeSwitch` |
| `shared/catalog/card.js` | `makeCard`, `CARD_STYLES` |
| `shared/catalog/article.js` | `makeArticle` |
<!-- /gen:shared -->

Local copies (drift): `src/post.ts` from `cauldron/src/scene/post.ts` (bloom from `shared/glow.js`, grade from `shared/grade.js`, film curve from `shared/output.js`); the zoom followers from `starchart/main.js`. See `docs/plans/modularize.md`.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 90 | The page |
| `src/README.md` | 26 | The source map; how to add a threshold |
| `src/main.ts` | 445 | Boot, camera, turn, input, the card's timing |
| `src/build.ts` | 5 | Yields to the browser during setup |
| `src/objects.ts` | 293 | The objects' specs and stops |
| `src/post.ts` | 178 | Bloom, grade, grain, film curve |
| `src/view/view.ts` | 122 | Renderer, camera, frame loop, sleep |
| `src/view/frames.ts` | 33 | Limits unfinished frames on both backends |
| `src/view/volume.ts` | 68 | Close views of a disc: the volume draws separately from the stars |
| `src/view/zoom.ts` | 149 | Zoom maths: followers, stops, frames |
| `src/objects/noise.ts` | 74 | The tiling noise bake |
| `src/objects/galaxy.ts` | 478 | The disc galaxy's dust and arm bakes and volume march |
| `src/objects/disc-samples.ts` | 30 | The Milky Way's fixed blue-noise offsets |
| `src/objects/milkyway.ts` | 190 | The Milky Way's arms, dust lanes and cluster birthplaces |
| `src/objects/milkybar.ts` | 43 | The Milky Way's central light volume |
| `src/objects/stars.ts` | 202 | Resolved stars, young clusters, knots |
| `src/objects/elliptical.ts` | 174 | An elliptical galaxy: the marched body, globular clusters, resolved stars, ring clusters, the core point |
| `src/objects/ring.ts` | 109 | A ring of young stars round the core: a flat band with knots, and a far galaxy in the gap |
| `src/objects/jet.ts` | 84 | A galaxy's jet and counter-jet: a column of light solved per pixel, with knots and strands |
| `src/objects/web.ts` | 192 | The cosmic web's particles as splats; the sub-boxes the camera sees, thinned by distance |
| `src/objects/webfield.ts` | 228 | The web's matter: the Zel'dovich bake in a worker, the void cut, the sort by sub-box |
| `src/objects/edge.ts` | 60 | The observable universe as a ball, past the web's x32 |
| `src/objects/mirror.ts` | 76 | The hall of mirrors: copies of the ball, past x128 |
| `src/objects/beyond.ts` | 81 | The thresholds past x1024: the random pick and the bag |
| `src/objects/beyond/bubbles.ts` | 140 | Threshold: the bubble multiverse |
| `src/objects/beyond/render.ts` | 169 | Threshold: render distance |
| `src/objects/beyond/foam.ts` | 254 | Threshold: quantum foam |
| `src/objects/beyond/hollow.ts` | 214 | Threshold: the hollow universe |
| `src/objects/beyond/branes.ts` | 294 | Threshold: branes |
| `src/objects/beyond/firmament.ts` | 525 | Threshold: the firmament, and the fly-in through its hatch |
| `src/objects/beyond/hole.ts` | 423 | Threshold: inside a black hole; Star Chart's Gargantua, ported to TSL |
| `src/objects/beyond/globe.ts` | 244 | Threshold: the snow globe on its desk |
| `src/objects/beyond/aeons.ts` | 382 | Threshold: cycles of aeons (Penrose): older universes behind ours, rings and spots on our first light |
| `src/objects/beyond/zoo.ts` | 437 | Threshold: the zoo: our universe in a jar on a lab shelf, an eye behind one-way glass |
| `src/objects/beyond/studio.ts` | 657 | Threshold: the studio set: the hall painted on a drop, our ball a prop on a wire, lamps in haze |
| `src/objects/beyond/dragons.ts` | 855 | Threshold: here be dragons: the hall as the known world on a sea chart, serpents in the margin, a lantern over the table |
| `src/objects/beyond/desk.ts` | 637 | Threshold: the desk toy: our ball on this menu's Signal Dial, on a monitor on a desk at night; a cursor taps it |
| `src/objects/beyond/copy.ts` | 25 | One copy of our ball as the hall draws it, for scenes that carry the hall on |
| `src/objects/beyond/kit.ts` | 99 | Parts for the prop scenes: one mesh from tubes, boxes, discs and quads, each with its kind |
| `src/objects/sky.ts` | 60 | The sky: near stars, far galaxies, the first-light veil at the edge |
| `src/ui/bar.ts` | 92 | The bar; the tray and the bar show each object's drawing, the line glyphs are the fallback |
| `src/drawings.ts` | 310 | The tray's and the bar's icons: one Signal Brut drawing per object, all one size, in three tones of its own colour, with no air, no side objects and no corner ticks (Tom, 2026-12-08: "deep field as well"); in black and white for the article's test. A tray tile rests in black and white; on hover a white flash opens from the centre and lets go to the colours, and the pick holds them (Tom, 2026-12-08: "have the mono brut icons and upon hover they fill out with the colour"); `duo()` gives the pair. `drawings-preview.html` (`noindex`) shows them under ?tone, beside the filmic set; its drawing code is a copy of this file |
| `src/ui/info.ts` | 75 | The card, the article and the turn clock, from the catalog kit; the Milky Way's spiral mark on the size chart. As a test, the article shows the object's brut drawing in black and white beside its look-back line (Tom, 2026-12-08: "as a test") |
| `src/ui/lookback.ts` | 65 | The look-back line: the card's figure, from now to the Big Bang |
| `src/ui/tint.ts` | 38 | Each object's colour; the bar takes it, as Star Chart's |
| `src/facts.ts` | 181 | The card and article facts per object, with sources |
| `src/articles.ts` | 62 | The article texts: our own words from each Wikipedia article, fun facts, other names, photos. Each text keeps Star Chart's length and voice: 2,000 to 2,400 characters in 5 paragraphs, the last line on what the toy draws |
| `photos/` | 18 files | The article photos and charts from Wikimedia Commons, WebP, 350 KB in all; credits in `CREDITS.md` |
| `src/sound.ts` | 151 | The space rumble's chain and its idle cut; the bed, the hall and the zoom mix are shared |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Sky | HDR (half float) | `scene.backgroundNode` (`sky.ts`) | Near stars and far galaxies, hashed on cube faces |
| Galaxy | HDR | `MeshBasicNodeMaterial`, back faces of a box (`galaxy.ts`) | Marches starlight and dust; premultiplied over the sky. Most discs take 12 steps above the dust, 48 to 144 in it and 12 below. The Milky Way allows up to 48 on each side and 288 inside. A fixed 64 x 64 blue-noise tile offsets each ray. Inside the layer the first steps lie closer together. Only the distant steps stretch on long paths. |
| Close disc | HDR | `volume.ts` | Inward of zoom 1.75, Standard draws the volume at up to 220,000 pixels with 20 to 60 dust steps (up to 220 in the Milky Way). Low takes 105,000 pixels and 14 to 42 steps (up to 154 in the Milky Way). High keeps full resolution and all steps. The sky and individual stars keep their resolution at every stop |
| Milky Way bar | R8 | `milkybar.ts`, 120 x 64 x 52 | The CPU bakes the square root of the light in one octant at 50 x 50 x 40 pc spacing. The march mirrors it across all three axes and compresses bright light as the view turns edge-on |
| Milky Way arm map | RGBA8 | `milkyway.ts`, 2048 x 1024 | A fixed noise field bends the arms and breaks up their lanes. Sheared clouds bridge the gaps. The four channels carry old and young light, dust cover and the fraction of young light tinted by hydrogen. The other discs use the arm bake below |
| Galaxy dust bake | RGBA8 | Two `QuadMesh` passes into a 768 x 8192 atlas at load, read back into a 768 x 512 x 16 `Data3DTexture` (`galaxy.ts`) | In the flow frame (angle, radius, height): R the billow field (two Worley scales stretched along the orbit, eroded by value noise), G the dust six steps toward the core, B the knot sites, A the dust above and below. The Milky Way combines both shadows into the light in G and stores mean dust cover in A. Long steps use this cover. The march turns the bake by its lookup angle. Close in, three octaves of fine noise (cells of R / 100, R / 260, R / 680) wear the billow edges and open holes where the steps resolve them. There the edges sharpen, the dust thickens and its glow dims, so the rifts read |
| Galaxy arm bake | RGBA16F | One `QuadMesh` pass into a 2048 x 1024 target at load, read in the march (`galaxy.ts`) | In the arm pattern's frame (angle, radius to 1.15 R): R arm light, G young light, B the dust envelope, A pink or blue knots. Each lane is sharp on its arm side and fades slowly inward; its edge ruffles at about 0.3 kpc; feathered spurs cross the arm in groups. A dust ring (the Sombrero's) is sharp on its inner edge and soft on its outer, with a faint band each side, and wanders a little in radius; in the march its main band closes the billows, so its edges read crisp |
| Elliptical | HDR | `MeshBasicNodeMaterial`, back faces of a sphere (`elliptical.ts`) | A Hernquist body and a faint cD envelope, marched along each ray with steps crowded at the closest point (u = b sinh s). No dust. A cored body (IC 1101) is flat inside its core, then falls as r^-2 and r^-4. The exposure falls with the frame inside the full view |
| Jet | HDR | `MeshBasicNodeMaterial`, back faces of an open cylinder, additive (`jet.ts`) | Each ray's closest approach to the jet's axis, in closed form: a core and a sheath that widen out, the named knots, two strands that wind and travel out, a slow grain. The counter-jet keeps 3 percent. M87's jet draws at 70 degrees to the eye, not its true 17: the eye is near |
| Ring | HDR | `MeshBasicNodeMaterial`, both faces of a flat plane, additive (`ring.ts`) | A band with a sharp inner edge and a slow outer fade. Knots and a fine grain read the noise bake's Worley cells and turn with the body. A thin layer seen at a slant shows more light, as 1 / cos. Hoag's far galaxy draws in the gap. The ring keeps full exposure |
| Stars | HDR | `SpriteNodeMaterial`, additive (`stars.ts`) | Resolved stars, clusters and knots. Two samples of the galaxy's dust bake, along each sight line inside the dust layer, dim and redden them. The Milky Way clips samples at the disc rim, staggers them by star and sets a minimum diffuse density on long sight lines. A knot is patchy pink gas from two noise octaves, with dim gaps, a broken rim and a white cluster core |
| Web | HDR | One `SpriteNodeMaterial` set, additive (`web.ts`) | The particles as soft splats of fixed size in space, with a sharp core for galaxies. A 500 Mpc tile splits into 512 sub-boxes; each instance finds its sub-box by a binary search with step masks. Up to 3 million on WebGPU, 1 million on WebGL2 |
| Edge | HDR | `MeshBasicNodeMaterial`, front faces of a sphere, additive (`edge.ts`) | Past the web's x32: the ball's foam and its limb-bright skin, solved per pixel |
| Mirror | HDR | `SpriteNodeMaterial`, additive (`mirror.ts`) | Past x128: the ball's copies, each solved per pixel on its sprite |
| Beyond | HDR | Sprites, lines, boxes and meshes (`beyond/`) | Past x1024: one threshold at a time |
| Bloom | 5 levels down, 4 up | `post.ts` | Threshold 0.55, cap 8 |
| Final | Screen | `RenderPipeline` (`post.ts`) | Bloom at 0.4, vignette, grain (a copy of shared grain: debt), film curve, sRGB, dither; Look Film adds shared Film after it |

### Uniforms

| Uniform | Type | Meaning | Range or default |
|---|---|---|---|
| `dustK` | float | Dust opacity per kpc | Milky Way 34, Sombrero 30 |
| `starL` | float | Starlight gain | 1 |
| `knotL` | float | Volume knot gain | 1 |
| `pat` | float | The arm pattern's angle, in turns | 0 to 1 |
| `tA`, `tB`, `offA`, `offB`, `wA` | float | The two flow phases | Set each frame |
| `exposure` | float | Before the film curve | 1.1 |

## Sound

| | |
|---|---|
| Graph | The loop at 0.12, then the zoom level, then a gain that eases in over 6 s, to the out (0.385, a compressor); 0.8 of it goes to a hall of three echoes |
| Engine | Web Audio; `audioKit` from `shared/stim.js` |
| Voices | The space rumble, Star Chart's (Tom, 2026-12-06): two brown-noise beds under 140 Hz, one per side, and twelve low sines round 69.3 Hz, rendered once into a 24 s seamless loop |
| Zoom | Star Chart's mix: +2.3 dB on the long lens, +1 dB wide, 0 dB full and at x4, -9 dB at x32 and past it |
| Sleep | Muted by default (the sound button). Left alone it fades from 86 s and stops at 90 s; the context suspends 3 s later. A press, a wheel or a key wakes it; a hidden stage stops it |

## Quality and performance

| | |
|---|---|
| Pixel ratio | Detail: Low is 1; Standard caps at 2 and 2.2 million pixels; High follows the screen, to 3 |
| Slow-frame step | `detail()`; off under the battery saver |
| Input latency | At most two frames wait for the GPU. When both slots are full, the next draw uses the latest input. WebGPU reports queue completion. WebGL2 checks a fence without waiting |
| Idle | The loop draws at the screen's rate while the zoom, a drag or a tilt moves, else 30; under the battery saver 30 and 15. It sleeps 60 s after the last input, the turn easing to a stop over 2 s. A hidden stage stops it |
| Reduced motion | The zoom jumps, the glide and the sway stop |
| Start-up | `buildSteps(6)`: four slices of the noise bake, the galaxies, the shader compile. Setup yields between objects and after about 8 ms of arm map work. Each galaxy bakes its dust on its first pick and shows when the bake lands. The web's field bakes in a worker, about 8 s. The page fills the web's light data in batches of 65,536 particles before showing it |
| Measured | First frame about 2 to 3 s on Tom's Mac, 2026-12-06. No fps figure yet |

## State and storage

| Key | Holds |
|---|---|
| `stimming.deepfield.object` | The last object |
| `stimming.deepfield.rate` | The turn speed |
| `stimming.deepfield.look` | Lively or Film |
| `stimming.deepfield.saver` | Battery saver, 1 or 0 |
| `stimming.deepfield.detail` | Low, Standard or High |
| `stimming.deepfield.cardStyle` | The card style |
| `stimming.deepfield.beyond` | The thresholds not yet seen |
| `stimming.deepfield.sound` | Sound on or off (the shell's button) |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js | Library | MIT | `CREDITS.md` |
| Worley noise (Steven Worley, 1996) | Technique | Idea, no licence | None |
| Interleaved gradient noise (Jorge Jimenez, 2014) | Technique | Idea, no licence | None |

## Tests and QA

- `tests/deepfield-zoom.test.mjs`: the followers, the glide, the stops, L, the sticky full view, the web's catches and far limit.
- Check both backends: `?gpu` and `?gl`. The console stays clean.

## Known issues

- No turn clock yet: the catalog kit has one (`shared/catalog/clock.ts`).
- No taps yet; Space does nothing.
- Turn shows on the cosmic web, which keeps no time.
- The menu icon is Edge (`shared/menu/icons/deepfield.js`), from the Star Chart icon round. The spike copy stays in `icons/spike/starchart-1/edge.js` while that round runs.
- The Sombrero has no guide image yet.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-f492` |
| Plans | `docs/plans/deepfield.md` |
| Version | None |
