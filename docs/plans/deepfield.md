# Deep Field (`deepfield`) plan

Status: active (Tom approved 2026-12-06); the MVP build runs (Tom lifted the gate, 2026-12-06) · Bean: `stimming-jld0` · Epic: `stimming-f492`

## Context

Tom (2026-12-06) wants a space band, Out there (Daarbuiten): Star Chart for stars, Planetarium for planets and moons, Deep Field for galaxies and larger things, with Galaxy alongside. Band plan: `docs/plans/outthere.md`.
Tom's words for Deep Field: "deep field is good for galaxies and other massive, strange and supra-galaxy scale items".
Deep Field is the second sister. It builds on the catalog kit (`shared/catalog/`, bean `stimming-2gks`) after Planetarium's MVP proves the kit (hard rule 5: one toy at a time). It starts in the Lab, in TypeScript, muted.

## Decisions (Tom, 2026-12-06)

| # | Question | Answer |
|---|---|---|
| 1 | Roster | Six groups, plus Star Chart's far objects. Tom: "plus the returning ones from star chart -- (may take these off star chart later who knows)". Star Chart keeps its own copies for now |
| 2 | Tap | One real event per kind of object: a supernova on a galaxy, a time-delayed supernova behind a lens, a falling galaxy stripped in a cluster, a sound ring on the largest things |
| 3 | View | As seen from Earth: each object at its true tilt, so it matches its photo. Star Chart's four stops. Turn is the galaxy's own spin. Clusters, lenses and the largest things keep no time |
| 4 | Stack | As Planetarium: three.js 0.186.1 WebGPU and TSL, true 3D, three's WebGL2 backend as the fallback. Tom set this direction for the sisters in the Planetarium chat |
| 5 | MVP | The Milky Way (the default), the Sombrero, the cosmic web |
| 6 | Card | The Milky Way beside each object at true scale, with a small drawn spiral mark. The figure slot holds the look-back line |
| 6b | Size | Tom, in the Planetarium chat: "star chart as well as deep field can benefit from our most generous space allowances". The S tier budget applies; the `tier` field stays Tom's to set |
| 6c | Icon | Edge (`icons/spike/starchart-1/edge.js`, the edge-on spiral), picked by Tom in the Planetarium chat ("for deepfield the galaxy one"). It lands with the Lab entry |
| 7 | Likeness | Hybrid, as Planetarium's surfaces: a small real image guides each galaxy (where stars and dust go); procedural stars, dust and all motion on top. Each file needs Tom's yes, its licence and a `CREDITS.md` row |
| 8 | The cosmic web | It fills space in 3D out to the edge of the observable universe (Tom, 2026-12-06: "keep going until the edge"). The full view frames about 2 Gly of it; near x16 the eye flies out through the edge. Its card size is the observable universe, about 93 Gly |

## The roster (full toy)

The tray holds one ribbon in six groups. Inside a group the objects run smallest to largest, as in Star Chart. Across the groups the scale rises, so the ribbon runs from one galaxy to the whole sky.

| Group | Objects |
|---|---|
| Spirals | Triangulum (M33), the Whirlpool (M51, with NGC 5195), the Milky Way (default), Andromeda (M31), the Pinwheel (M101) |
| Ellipticals and lenticulars | Centaurus A, M87 (Virgo A, with its jet), 3C 273 (the quasar in its host galaxy, with its jet), IC 1101 |
| Odd shapes | Hoag's Object, the Cartwheel, the Sombrero (M104), NGC 4650A (a polar ring), Malin 1 |
| Collisions | The Mice, the Antennae, the Tadpole, Stephan's Quintet |
| Clusters and lenses | The Cosmic Horseshoe (an Einstein ring), the Einstein Cross (Huchra's Lens), the Bullet Cluster, El Gordo, the Coma Cluster, Abell 2744 (Pandora's Cluster, UHZ1 behind it), MACS J0416 (Mothra's lens), WHL0137-08 (the Sunrise Arc, Earendel's lens) |
| The largest and farthest | MoM-z14 (the farthest galaxy), Porphyrion (jets 23 Mly long), the Boötes void, Laniakea, the cosmic web, the cosmic microwave background |

Thirty-two objects. The exact order inside each group comes from the card facts.
Calls in the roster (Tom can change them):

- The last group is renamed The largest and farthest, so MoM-z14 fits beside the CMB.
- Sagittarius A* and Pōwehi are not entries. They show as the core points of the Milky Way and M87; the article names them.
- Gargantua stays out: it is fiction.
- A Deep Field copy of a Star Chart object draws at galaxy or cluster scale, never as Star Chart's close view.

## Play

| Input | Does |
|---|---|
| Tap | From the full view inward only, on the object only; empty sky does nothing; far out a tap does nothing. The event for the object's kind starts where the hand is (table below). Up to 8 events at once; one more tap does nothing until one ends. Hover brightens the target; press and hold swells it; the event goes on release, as Star Chart |
| Drag | A galaxy swivels to edge-on and past it, 90 degrees each way, and turns about its own axis; it stays where it is left, and a double click brings back the catalog view (Tom: "allow us to swivel to their sides too", 2026-12-06). The cosmic web tilts up to 18 degrees each way through a critically damped follower and eases home in about 2 s, with no overshoot. The long lens holds still |
| Zoom (wheel, pinch, - and =) | One zoom through four stops: long lens, wide, full, pull back to x32. Star Chart's followers, magnet notches, sticky stops and the house Zoom weight. The wheel direction is inverted, as Star Chart |
| L | Glides to the next stop: long lens, full, wide |
| Object (bar, O) | Opens the tray: one ribbon on `shared/signal-tray.ts`, the groups above. The button shows the object's glyph and name. `[` and `]` step objects |
| Turn (T) | Real time, ×5, ×10 (default), ×25, ×100 of each object's base rate. The time clock shows over the rail |
| Info (I) | The card in any view; a second i opens the article |
| Space | Starts the object's event at its centre. A key only |

Every visit opens at x32 and glides in to the full view (6.5 s, even S-curve), as Star Chart. The card plays 2 s after the view rests.

### The tap: one real event per kind

| Kind | Objects | A tap does |
|---|---|---|
| Galaxy | Spirals, ellipticals, odd shapes, collisions, MoM-z14, Porphyrion | A supernova at the tap. One star outshines the core for a few seconds in the house lens flare (`shared/flare.js` parts, ported under a K mark), then fades over about 20 s. A faint light echo ring spreads through the dust round it |
| Lens | The Cosmic Horseshoe, the Einstein Cross, and a cluster lens whose facts say so | A supernova in the galaxy behind the lens. It lights in each lensed image one after another, as SN Refsdal did (2014, 2015) |
| Cluster | The Bullet Cluster, El Gordo, Coma, Abell 2744 | A galaxy falls in from the tap side. The cluster's hot gas strips its gas into a blue tail: a jellyfish galaxy |
| The largest | The Boötes void, Laniakea, the cosmic web, the CMB | A sound ring spreads from the tap: the early universe's sound wave, frozen at about 490 Mly (baryon acoustic oscillations). Galaxies on the ring brighten a little, then it fades |

- Events keep their own pace. Turn does not speed them.
- No flash rises faster than 0.3 s. At most 3 flashes start each second. No full-frame white (photosensitive safety).
- Calm slows and dims them. Reduced motion keeps them, softer (70 percent) and slower (80 percent), as Star Chart.

## The view

- **Tilt:** each object at its true tilt and position angle as seen from Earth, north up: the Whirlpool face-on, Andromeda at 77 degrees, the Sombrero edge-on. The Milky Way, which nobody has seen from outside, stands at a 30 degree tilt, as the Gaia maps draw it.
- **Camera:** perspective, true 3D. Each object's stops sit on one camera path through its scene.

| Stop | Galaxy | The cosmic web |
|---|---|---|
| Long lens | A stretch of one arm: dust lanes, pink star-forming knots, blue young clusters, single stars resolved. On the Milky Way, the Sun's stretch of the Orion Arm, with no label. A slow sway, half a percent of the view | One knot where threads meet: a cluster of galaxy points |
| Wide | The core and one arm | A few threads and the voids between |
| Full | The whole object, sky round it. The card plays here | About 2 Gly of the web, running out of frame on every side. The card plays here |
| Out (x32) | The object shrinks into a deep field of thousands of galaxies: specks, small galaxies and a few large ones | The eye is outside the edge: the observable universe shows as a ball |

### Turn at galaxy scale

- A disc spins on its true rotation curve: the inner parts turn faster in angle, the arm pattern turns slower than its stars, and the dust flows through the arms. The arm pattern turns rigid at its pattern speed; the stars and the dust move at their own speed and reset unseen, so the arms never wind up.
- The base rate is the turn at the disc's half-light radius. At ×10 one turn takes 60 to 120 s, on Star Chart's log rule (`clockOf`). The Milky Way's turn takes about 230 million years, so 1 s is about 2 to 4 million years.
- An elliptical has no disc: its stars drift on their random orbits.
- A collision holds at its observed moment; each disc in it spins.
- Clusters, lenses, MoM-z14 and the largest things keep no time and show no clock.

## The card and the kit

### The card (Deep Field's values for the kit's options)

| Part | Deep Field |
|---|---|
| Compare | The Milky Way beside the object at true scale, both as circles of their diameters. The Milky Way stands at the left and counts as 1. Its mark is a small drawn spiral glyph, cap height, in the card's ink: `[spiral] 1 : 0.55`. The Milky Way's own card has none |
| Lines | The name in the object's colour; the type in plain words ("barred spiral galaxy", "galaxy cluster", "void"), then its class after the slash (SBbc, Sa, E0) where one exists; the catalogue name where it differs |
| Rows | Size (diameter), mass, distance. Each only where it applies |
| Units | ly, kly, Mly, Gly, M☉. A far object gives its distance as Star Chart does: "redshift 14.44, light 13.5 billion years old" |
| Figure slot | The look-back line: a hairline from now to the Big Bang on a log scale; a dot marks when the object's light left it, labelled ("light left 31 million years ago"). The Milky Way's dot sits at now, with no label; the CMB's at the end, 13.8 billion years. The cosmic web, which is everywhere, lights the whole line |
| Styles | Intro (default), Stamp, Caption, as Star Chart; the Stage Text Edge Rule |

Facts and texts come from each object's Wikipedia article, with the URL kept as `wiki`, as Star Chart. "About" marks an estimate.

### What Deep Field needs from `shared/catalog/` (bean `stimming-2gks`)

The same parts as Planetarium, plus two options. `docs/plans/planetarium.md` lists both under Kit options for Deep Field (2026-12-06).

| Kit part | Deep Field passes | Beyond Planetarium |
|---|---|---|
| `types.ts` | `CatalogFact` per object | None |
| `card.ts`, `card.css` | compare `{ glyph, name: 'Milky Way' }`, the row keys, `figure(id)` for the look-back line, the units, `setView(view)` | `glyph` takes an SVG node or markup, not only a text character |
| `article.ts`, `article.css` | Texts in `articles.ts`; photos stream from Commons (Hubble, JWST), each file with Tom's yes | None |
| `rail.ts`, `rail.css` | The four stops, the notches, x32, tap to glide | None |
| `clock.ts`, `clock.css` | Each object's period in seconds; null keeps no time | The unit ladder reaches million and billion years in plain words: "1 s = 3.8 million years · +120 million years". Still no powers of ten |

Not from the kit: the tray (already shared), the tray glyphs, the look-back line, the renderer, the events, sound and eggs. These stay in the toy.

## How it is built

### Stack

three.js 0.186.1 WebGPU and TSL, strict TypeScript from the first commit (`deepfield/src/main.ts`, `tsconfig.json` copied from `fakecash/`). The importmap is Galaxy's block, word for word.

| Part | Rule |
|---|---|
| Backend | Planetarium's rule, copied from `cauldron/src/backend.ts`: WebGL2 on Firefox-based browsers, `?gl` and `?gpu` force one; the start deadline runs on drawn frames (`visibleDeadline`) |
| Fallback | Everything that must show runs on both backends: star points are instanced, and each star's place is a function of time (its orbit), so no compute state is needed. Compute holds only extras: a falling galaxy's stripped gas, more stars. On WebGL2 they step down to fewer instanced points. No WebGL2 at all: the still and one line |
| Ladder | `shared/detail.js`: pixel ratio, then effect buffers, then counts |

### The scene

| Part | Build |
|---|---|
| Guide | One small image per galaxy (about 512 px webp, 30 to 80 KB; NASA public domain, ESA/Hubble or ESA/Webb CC BY 4.0), read once at load, deprojected by the galaxy's tilt into a face-on density map for stars and one for dust. The Milky Way has no outside photo, so it is procedural. The cosmic web is procedural |
| Stars | Instanced points: 160,000 on WebGPU and 60,000 on WebGL2 in the MVP. Each has a seed: radius, height, phase, age. Old stars gold in the bulge and halo, young stars blue in the arms. Young stars are born in clusters on an arm, drift and fade together, and reset unseen; half the clusters carry a pink knot. The dust column at each star dims it. A point glows with a hard core and a soft halo, no spikes |
| Dust and gas | Star Chart's 3C 273 craft (QBAKE, the Epsilon Aurigae march), ported to TSL (Tom, 2026-12-06). The GPU bakes the billows once at load in the dust's flow frame: two Worley scales stretched along the orbit, eroded by value noise, with the dust toward the core and the dust above and below as shade channels. The bake is read back into a 3D texture (768 x 512 x 16). The march turns it by its lookup angle, in two flow phases that reset unseen. The march splits at the dust layer, jitters with interleaved gradient noise, absorbs with Beer-Lambert (blue more than red) and shades each billow one step toward the core. Lanes sit on each arm's inner edge. Guide images come later, with Tom's yes per file |
| Core | A bright compact core; on the Milky Way, Sagittarius A* as one point |
| Edge-on | The same model seen from the side: the Sombrero's dark dust ring across its bright bulge and halo, globular clusters as points round it |
| Cosmic web | 1,600 knots in a 1 Gpc box, each joined to its three nearest. Galaxy points sit in the knots (Plummer balls by mass) and along the threads; a few stand in the voids. The box repeats round the aim point, so the web has no edge. A faint gas glow runs along the threads and thins away close in. The heaviest knot is a rich cluster at the long lens |
| Deep field | The sky at infinity: hashed cells on a cube, one layer of near stars and one of far galaxies (specks, small discs, a few larger ones). The far galaxies brighten toward x32. Star Chart's lens-scene craft comes later |
| Events | Supernova and echo, sound ring (MVP); time-delayed lens supernova, jellyfish infall (later) |
| Post | Cauldron's TSL post under a K mark: bloom, the grade, fine grain, the film curve, one sRGB step. Lens dirt comes later |

Seeds and crafts are copied as logic under K marks. A toy never imports from another toy.

### Not Galaxy

Galaxy is a sandbox: 330,000 particles round heavy wells, additive neon streaks, trails, a purple-cyan accent, no names. Deep Field is a catalog of real objects, and its look holds to these rules:

- No trails and no afterimage pass. Stars are points, not streaks.
- Dust absorbs. Dark lanes are part of every disc.
- Colours come from real star populations and real images: old gold, young blue, hydrogen pink. No wall-to-wall neon.
- Star Chart's film grade and lens; the card and the article.

### Bar, settings, Dev

| Control | Content |
|---|---|
| Actions | Object (the tray), Turn, Info |
| Settings | Motion (Lively, Calm); the shell's Quality row |
| Sound | Star Chart's space rumble (Tom, 2026-12-06: "have the space rumble from star chart here too"). Muted by default; no other layers until Tom names them |
| Dev (`?dev`) | Camera POV rows per stop (position, aim, focal length); exposure, bloom, grade; dust density, star light, knot light |

Settings persist under `stimming.deepfield.<key>`.

### Frame loop

Lively on input, a glide or an event. Drifting at 30 fps (the turn). Asleep 60 s after the last input, easing to a stop over 2 s. Hidden: the loop and the clocks stop. Reduced motion: no drift or sway, the zoom jumps, taps answer more softly. Load reports with `stage()` and `buildSteps()`.

### Files

| Path | Holds |
|---|---|
| `deepfield/index.html` | The page; Galaxy's importmap; `<script type="module" src="./dist/main.js">` |
| `deepfield/src/main.ts`, `state.ts`, `backend.ts`, `qa.ts` | Boot, shared state, backend pick, test hooks |
| `deepfield/src/view/` | Camera, stops, sway, gestures |
| `deepfield/src/objects/` | Galaxy (stars, dust, core), the cosmic web, the deep field backdrop |
| `deepfield/src/events/` | Supernova and echo, sound ring |
| `deepfield/src/post/` | Bloom, grade, grain, flare |
| `deepfield/src/ui/` | Bar spec, tray glyphs, the spiral mark, the look-back line |
| `deepfield/src/facts.ts`, `articles.ts` | The card and article values, with sources |
| `deepfield/src/README.md` | Required past about 10 files |
| `docs/toys/deepfield.md` | The toy doc, from the template |

## Overlap

| Toy | Overlap | Answer |
|---|---|---|
| Galaxy | Both draw galaxies on WebGPU | Different by kind and by look: a catalog of real objects with dust, real colours and the film grade, against a neon particle sandbox. See Not Galaxy |
| Star Chart | 3C 273, Sagittarius A*, Pōwehi, UHZ1, MoM-z14, the Einstein Cross and the lens fields | Tom: the far objects return in Deep Field, drawn at galaxy or cluster scale; Star Chart may drop them later (Tom's call). The holes stay Star Chart's: Deep Field shows them only as core points. Star Chart's files are not touched |
| Event horizon | A black hole traced up close | Deep Field draws no hole close-up |
| Idea pool | Zoom ladder (190, "atom to galaxy") is in the pool, not Cut | Different: Deep Field is a catalog, not a powers-of-ten scroll. Nothing in Cut is close |

## MVP (bean `stimming-jld0`)

The Milky Way (the default), the Sombrero, the cosmic web. Each step is one thing Tom judges live in the pane, one visual change at a time.

0. **Gate.** Lifted by Tom (2026-12-06): "Get an MVP". The card, the rail and the clock still wait for the kit (`stimming-2gks`).
1. **Scaffold.** The page, the backend pick, the bar (Object, Turn, Info), the tray with three glyphs, grey stand-ins. The kit card with the spiral mark and the look-back line. Tom judges the card.
2. **The camera.** Four stops on each object, the glide in from x32, the sway, the rail, L, the drag tilt. Tom judges it in motion, on stand-ins.
3. **The Milky Way's stars.** Bulge, bar, arms, populations by colour, the turn on its rotation curve.
4. **The Milky Way's dust and gas.** The baked volume, dark lanes, pink knots, the core point.
5. **The Sombrero.** Its guide image (Tom's yes on the file, its licence, a `CREDITS.md` row). Edge-on: the dust ring, the bulge, the halo, globular clusters.
6. **The deep field.** The x32 backdrop behind both galaxies.
7. **The cosmic web.** Threads, knots, voids; the flight out to the edge.
8. **The taps.** The supernova and its echo on the two galaxies; the sound ring on the web.
9. **Finish.** The turn clock; the article for the three objects (text only; photos wait for Tom's yes per file); Dev rows; the frame loop, reduced motion, the ladder; both backends; the phone sizes.
10. **Docs and Lab entry.** The toy doc. The `toys.json` entry, the Lab tile and the Edge icon are a menu change: their own bean and Tom's yes. Series `outthere` after the menu session's work (`stimming-gy43`).

Waits: the other 29 objects, the lens and cluster taps, eggs, sound past the rumble, photos.

## Easter egg: past the web (Tom, 2026-12-06)

Tom: "have the cosmic web zoom out a little more -- after -- go to zany, interpretative, the theorized of what is out side of that -- and then if you keep zooming out we coud allude to string univeres, quantum or multiverse -- at random -- let's go with that as an ulta easter egg to this one".

- The cosmic web's zoom runs a little past x32. Built: a second push goes on to x128, where the observable universe shows as a ball (14.3 Gpc radius), the web a fine foam inside, the first light a warm skin at its limb.
- Past that, a zany, interpretive view of what theory puts outside the universe. Tom picked the hall of mirrors (2026-12-06): a third push goes on to x1024, and the ball repeats on every side as in a wraparound universe, each copy turned 36 degrees (the dodecahedral space idea, Luminet 2003). The turn shows as a warm side on each skin.
- A further push goes on to a threshold: one of fifteen, picked at random. None repeats until all fifteen are seen. Tom asked for five tongue in cheek, five from edge-case conspiracy and five from deep science, then: "All of them -- 2 by 2" (2026-12-06). They are built two at a time; the order is a call.

| # | Family | Threshold | What shows |
|---|---|---|---|
| 1 | Tongue in cheek | Turtles all the way down | The ball rests on a turtle, on a turtle, on a turtle |
| 2 | Tongue in cheek | Snow globe | The ball is a snow globe on a desk; a hand shakes it and the galaxies swirl like snow |
| 3 | Tongue in cheek | The desk toy | The universe is one toy on this menu; a cursor taps it |
| 4 | Tongue in cheek | Here be dragons | The edge of an old sea chart, sea serpents in the margin |
| 5 | Tongue in cheek | Under construction | Cones, tape and a sign: more universe coming soon |
| 6 | Conspiracy | Render distance | Past the edge the world stops loading: a wireframe grid, coarse blocks, a spinning load mark |
| 7 | Conspiracy | The firmament | The edge is a hard dome: painted stars, rivets, seams, a service hatch |
| 8 | Conspiracy | The studio set | The edge is a painted backdrop; behind it scaffolding, lamps and an empty director's chair |
| 9 | Conspiracy | Hollow universe | The view turns inside out: we lived on the inner skin of a shell |
| 10 | Conspiracy | The zoo | The ball sits in a lab jar on a shelf, labelled, behind one-way glass; an eye blinks |
| 11 | Deep science | Bubble multiverse | Our ball is one bubble in a boiling sea; a bruise marks where a neighbour touched it (eternal inflation) |
| 12 | Deep science | Branes | Our universe is a glowing sheet, a second sheet close by; they clap together: a new Big Bang (string theory) |
| 13 | Deep science | Quantum foam | Space itself fizzes; tiny wormholes open and close |
| 14 | Deep science | Inside a black hole | Our ball sits inside the horizon of a black hole in a larger universe |
| 15 | Deep science | Cycles of aeons | An older, faded universe behind ours; its warm rings print on our first light (Penrose) |

Pairs, in build order (a call): 11 and 6, 13 and 9, 12 and 7, 14 and 2, 15 and 10, 8 and 4, then 3. Tom held 1 and 5 back ("do toy desk -- not turtles"); they are not built.
- It is an ultra egg of the cosmic web only.

## Later: First Light (Tom, 2026-12-06)

Tom: "we want a scene later on like this", showing the First Light icon (`firstlight.js`). The young universe is a dark fog. The first star burns a clear bubble in it. The fog glows where the light meets it, and shafts of light leak out through gaps. One more first star burns far off. A later object, not in the MVP.

## Calls in this plan (Tom can change them)

- The calls listed under The roster.
- The tray button is Object, key O. Space starts the event at the object's centre.
- The Milky Way's long lens frames the Sun's stretch of the Orion Arm, with no label.
- The cosmic web lights the whole look-back line.
- The Milky Way's turn: about 230 million years, so 1 s is about 2 to 4 million years at ×10.

## Risks

| Risk | Answer |
|---|---|
| The build starts before Planetarium proves the stack and the kit | Step 0 holds it (hard rule 5) |
| The Milky Way reads as Galaxy's particle swirl | The Not Galaxy rules; dust lanes first in step 4; Tom compares side by side |
| A galaxy reads as a texture on a card | True 3D stars and a marched dust volume; the tilt and the drag show depth |
| A million points cost too much on a phone | The ladder steps counts down; WebGL2 starts at 250,000 |
| A supernova flash harms a photosensitive viewer | Soft rise of 0.3 s or more, 3 starts a second at most |
| TSL `select()` hides shared maths in one branch | Step and mix masks in vertex code |
| WebGPU start stalls in a hidden tab | `visibleDeadline`, as Cauldron |

## Verification

- `npm run build`, then `npm run check`: 0 errors. Pure logic (stop maths, the rotation curve, the look-back scale, the compare ratio) gets `.test.mjs` files in `tests/`.
- Tom's dev server on port 8000 (never start one); the in-app pane at `http://localhost:8000/deepfield/`, and again with `?gl` and `?gpu`. No Playwright.
- 1280 px, 375 x 812, 812 x 375. Every control and gesture. Reduced motion. A hidden tab stops the loop. Idle sleep.
- The console stays clean at load and in play. `du -sh deepfield` stays inside the budget.
