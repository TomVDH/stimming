---
# stimming-o6yu
title: 'Attributions: audit main-shelf and Slate toys'
status: completed
type: task
priority: normal
created_at: 2026-12-15T02:12:53Z
updated_at: 2026-12-15T02:17:36Z
---

Read-only audit. Tom, 2026-12-14: 'let's spin off a sonnet chat to see if we got all attributions across main and slate toys figured out'.

## Attribution audit, 2026-12-14 (stimming-o6yu)

**Answer: no, not complete.** The main gaps are Beer pour, recorded audio, Storm Passage and Ponlai code on two toys, and "Used in" names that keep rows out of the annex.

### Scope rule
- Main shelf: `number` and `version` in `toys.json`, not archived. I added Glowworm cave, Ten seconds, Music box, Tesseract and Animal coats: they sit in the main section of `index.html` with a number and no `version`.
- Slate: `"slate": true` in `toys.json` (`docs/menu.md`), not archived. Some also carry `version`.
- Slate with no page folder, so nothing to audit: Contraption, Marble run, Paper tear, Pizza toss, Card riffle, Tape measure, Typewriter, Whip crack.
- Method: keyword and import scan of toy sources and `shared/`, plus docs and history for the hits. Not a line by line read. A borrowing with no comment would not show.

### Credited in
- **page** = `credits/index.html`. **md** = `CREDITS.md`. A row reaches a toy's annex only if "Used in" names the toy exactly as `toys.json` does, or as `name (...)` (`shared/annex.js:429`).

### Pieces on many toys
| Piece | Kind | Source or author | Licence | Credited where |
|---|---|---|---|---|
| three.js 0.170.0, 0.186.1 and addons | library | three.js authors | MIT | page, as "Most 3D toys": no annex shows it |
| GSAP 3.13.0 (intro, so every page) | library | GreenSock | GSAP Standard License | page, list of 8 names is short and stale |
| Tone.js 15.0.4 | library | Yotam Mann and others | MIT | page, as "Toys with sound" |
| culori 4.0.1 (shell, Pop field) | library | Dan Burzo and others | MIT | page |
| B612, Iosevka Term Slab | fonts | PolarSys; Renzhi Li | OFL 1.1 | page, md |
| Hash without Sine | shader code | Dave Hoskins | MIT | page, as "Many toys" |
| Simple Icons service marks | SVG | Simple Icons | CC0 | page, md |
| Narkowicz ACES curve (`2.51x`) in `shared/output.js:22` and toys | shader code | Krzysztof Narkowicz | CC0 (from memory, check) | **missing** (page credits only Hill's fit) |
| Smooth minimum, capsule and cone formulas | formulas | Inigo Quilez | published formulas | page, 4 names only |

### Per toy (pieces beyond the set above)

**Albedo** (Slate, main)
| Piece | Kind | Source | Licence | Credited |
|---|---|---|---|---|
| Central Singapore roads, `albedo/data/singapore.json` | map data | OpenStreetMap | ODbL | md; **missing on page** |
| Fine sea shading and spray via `shared/waterscape.ts` (`albedo/src/water.ts:76`) | code, spray mask | Heldeneye, Storm Passage | MIT | page says "FX lab" only |

**Flare stack**
| Piece | Kind | Source | Licence | Credited |
|---|---|---|---|---|
| Fine sea shading, spray mask | code, image | Storm Passage | MIT | page says "FX lab" only |
| Spray kinds, `shared/spray.ts:3` | adapted code | Ponlai | MIT | **missing** for this toy (page: Ship launch only) |
| Ocean after Buoy Business bake | adapted code | Buoy Business | unknown | **missing** |

**Beer pour**: nothing from `beer/CREDITS.md` is in md or on the page.
| Piece | Kind | Source | Licence | Credited |
|---|---|---|---|---|
| Oak Veneer 01, Studio Small 09 | textures, HDRI | Poly Haven | CC0 | `beer/CREDITS.md` only |
| Duvel wordmark and labels | brand art | Duvel Moortgat | trademark, no licence | `beer/CREDITS.md` only |
| Westmalle crest | photo cut-out | Ludovic Péron, Commons | CC BY-SA 3.0 | `beer/CREDITS.md` only |
| Westmalle label and logo | brand art | Westmalle (from Tom) | trademark, no licence | `beer/CREDITS.md` only |
| Chimay label and shield | photo cut-out | LeeKeoma, Commons | CC0, trademarks | `beer/CREDITS.md` only |
| Kwak labels and signature | photo cut-outs | Marie-Lan Nguyen; Ccyyrree | CC BY 2.5; CC0 | `beer/CREDITS.md` only |
| Kriek label and wordmark | photo cut-out | Fsteggink2 | CC BY-SA 4.0 | `beer/CREDITS.md` only |
| Beer facts, `beer/info.js` | text references (guess: rewritten) | Wikipedia | CC BY-SA if copied | source links in the toy |

**Other toys**
| Toy | Piece | Kind | Source | Licence | Credited |
|---|---|---|---|---|---|
| Border Run | OSM, PDOK, Flemish, Brussels, WorldCover | data | as on page | as on page | page, md |
| Contour map | `contour/strangereal.png` | map image of Ace Combat's world | "a fan world map", author unknown | unknown | **missing** (`docs/toys/contour.md:145`) |
| Deep Field | article photos and charts | images | Commons, per file | PD, CC BY, CC BY-SA | page, md |
| Deep Field | object facts, `deepfield/src/objects.ts:131` | references | Wikipedia | n/a (guess: facts only) | source links |
| Dijkstra | `dijkstra/maps/*.bin` | map data | OpenStreetMap | ODbL | page, md, on stage |
| East Van postcards | five texture sets in `eastvan/postcard/real/assets/` | textures | Poly Haven | CC0 | page says "East Van": name does not match |
| Fake Cash | `fakecash/bills/*.webp` portraits, note art, masks | images | unknown (guess: generated, of people Tom knows) | unknown | **missing** |
| Fire | volume fire shading | ported code | three.js example | MIT | page, md |
| Fireworks | simplex-noise, ZzFX | libraries | Jonas Wagner; Frank Force | MIT | page |
| Fireworks | `fireworks/sfx/*.mp3` | recordings | downloaded, source unknown | unknown | **missing** |
| Fog horn (Slate) | `vlootzak-side.webp`, `vlootzak-end.webp` | renders of Havoc's bulker model | Havoc, `foghorn/CREDITS.md` | source licence unknown | **missing on page** |
| Frietkot | Tilt Neon, Courgette | fonts | Google Fonts | OFL 1.1 | page, md |
| Fruit slice | behaviour ideas | reference | raspberry.luruke.com | no licence, no code copied | **missing** (reference only, `docs/toys/fruit.md:49`) |
| Glass | `glass/gunshot.wav` | recording | downloaded, source unknown | unknown | **missing** |
| Ice breach | `icebreach/akula.glb` | model | Buoy Business | "Used with permission" | page, md |
| Ice breach | ICEX photos, Akula side plan (`docs/toys/icebreach.md:30`) | references | Commons, unknown | n/a | missing (reference only) |
| Jet hover (Slate) | Harrier, Su-57, Tu-160, Tu-95 models; Cadiz Wilderness plate | models, photo | 42manako, KOG_THORNS, helijah, Bob Wick | CC BY 4.0; PD | page, md |
| Ten seconds | `launch/thrust.mp3` | recording | downloaded, source unknown (a commit calls it Tom's; Tom later said all downloaded) | unknown | **missing** |
| Lit motorway | `motorway/roads.json` | map data | OpenStreetMap | ODbL | page, md, on stage |
| Morpher | Liquid look | inspiration | Radiant, Paul Bakaus | MIT | page, md |
| Neon Hum, Night vision | simplex-noise | library | Jonas Wagner | MIT | page |
| Observatory | HYG v4.4; Pine Tree model | data, model | David Nash; Wersaus33 | CC BY-SA 4.0; CC BY 4.0 | page, md |
| Observatory | hill, scope and dome references (`observatory/src/world/hill.ts:11`) | references | Commons photos, ESO chart | n/a | missing (reference only) |
| Oscilloscope | 21 MIDI arrangements, instrument kits | music, samples | onlinesequencer.net | unknown; songs in copyright | page (one line, no titles), md |
| Planetarium | maps in `planetarium/maps/`, article photos | data, images | NASA, USGS, DLR, others | per file; Mimas DLR terms unconfirmed | page, md (all files named) |
| Planetarium | probe camera facts, `shared/probecam.ts:122` | references | Wikipedia, NSSDC, NASA pages | n/a | source comments only |
| Pop field | simplex-noise; Ashima simplex | library, code | Wagner; McEwan, Gustavson | MIT | page, md |
| Pressure washer | gull shadow | baked image | Ray (xxroomanxx) | CC BY 4.0 | page, md |
| Pressure washer | Ecce Homo of Borja, drawn in code (`washer/index.html:4218`) | painted homage | Cecilia Giménez, over Elías García Martínez | unknown | **missing** |
| Pressure washer | "CANIS CANEM EDIT" (`washer/index.html:4216`), `fresco-dog.png` | quote; image | game title, Bully (guess); Tom's dog | n/a | missing (no credit likely needed) |
| Railgun | simplex-noise | library | Jonas Wagner | MIT | page |
| Railgun | `shot.mp3`, `boom.mp3`, `impact.mp3`, `thrust.mp3` | recordings | downloaded, source unknown | unknown | **missing** |
| Rain on glass | rain sim (`shared/wetglass-sim.ts`) | adapted code | Radiant, Bakaus; RainEffect, Bebber | MIT; RainEffect unknown | page, md |
| Rain on glass | `rain-bed.mp3` | recording | eryliaa, Pixabay | Pixabay | page, md |
| Scramble crossing (Slate) | `scramble/sites/*.json` | map data | OpenStreetMap | ODbL | md; **missing on page** |
| Sonar | `sonar/ping.mp3` | recording | downloaded, source unknown | unknown | **missing** |
| Soupe Nocturne | Ashima simplex (`cauldron/src/scene/steam.ts:47`), volume fire | code | Ashima; three.js | MIT | page says "Soup cauldron": name does not match |
| Star Chart | article photos | images | Commons, per file | PD, CC0, CC BY, CC BY-SA | page says "Star catalog": name does not match |
| Star Chart | constellation figures | data | Stellarium; Hipparcos | CC BY-SA 4.0; ESA | page, md |
| Star Chart | black hole ideas (`docs/toys/starchart.md:52`) | inspiration | MisterPrada singularity | no licence, ideas only | missing (reference only) |
| Train Ride | OSM, swisstopo, Swiss land data, Terrain Tiles, horn | data, sound | as on page | as on page | page, md |
| Train Ride | `trainride/sound/` cabin and pass-by clips (`trainride/src/sound/sound.ts:9`) | recordings | freesound community via Pixabay | not recorded | **missing** |
| Wafer hunt (Slate) | 6502, 6800 layouts | data | Visual 6502 | CC BY-NC-SA 3.0 (non-commercial) | page, md |
| Wind map | Ashima simplex | code | Ashima | MIT | page, md |
| Window seat | Terrain Tiles, CDEM, WorldCover | data | as on page | as on page | page, md |
| Window seat | `window/cabin.mp3` (`window/src/main.ts:2207`) | recording | freesound community 180218 | not recorded | **missing** |
| Window seat | hand-traced world map, `window/src/ode.ts:1` | traced map | Ace Combat's Strangereal; map author unknown | unknown | **missing** |
| Window seat | sea "after havoc", lens flare "after Buoy Business"; winglet from Commons photos (`window/src/main.ts:541`) | adapted code, references | Havoc, Buoy Business, Commons | unknown | **missing** |
| Toys using `shared/flare.js` or `shared/bokeh.js` | flare and bokeh "after Buoy Business" | adapted code | Buoy Business | unknown | **missing** |
| Night catapult (Slate) | Enterprise carrier; volume fire | model, code | Muhamad Mirza Arrafi; three.js | CC BY 4.0; MIT | model: page, md. Fire code: not under this name |

**Volume fire names:** Beer pour, Night catapult, Ice breach, Planetarium, Star Chart, Tablecloth yank, Volcano and Wrecking ball mention it in source (guess that each uses it). The page names only Fire, Soup cauldron, Jet hover and "smoke in other toys".

### Nothing found beyond the shared set
Aquarium, Balloon letters, Singing bowl, Bread Machine, Bubble wand, Boomerang, Robot car park, Car wash, Cloud chamber, Chladni plate, Lonely light, Dandelion, Deep vent, Dichroic glass, Domino Day, Döner, Double slit, Epicycles, Googly eyes, Ferrofluid, Fidget board, Crinkle foil, Galaxy, Gas giant dive, Glow paper, Glowworm cave, Green wave, Harmonograph, Hurricane eye, Ice tray, Ink Water, Interchange trails, Jellyfish tank, Kaleidoscope, Kintsugi, Lathe, Lava lamp, Lava coast, Leaf shadows, Lichtenberg burn, Magnet balls, Marbling, Mesh ball, Milk crown, Moire veils, Music box, Oil slick, Opal turn, Paper plane, Pea pod, Pendulum wave, Glowing pickle, Pin art, Plasma globe, Caustic pool, Pottery wheel, Hydraulic press, Prism, Purr, Heat putty, Intergalactic Ramen, Rose window, Rupert's drop, Schlieren candle, AnnaOS (js-yaml is on the page as "ShadyOS": name does not match), Pencil sharpener, Snow globe, Soap cutting, Parcel sorter, Sorting sounds, Spark wheel, Steel wool, Stir vortex, Skipping stones, Subway, Tablecloth yank, Leaky condo, Terrarium, Tesseract, Glowing tide, Tilt maze, Tornado alley, Traffic wave, Star trails, Animal coats, TV tree, Night viaduct, Volcano, Smoke ring cannon, Beach walker, Water wheel, Wave machine, Whiteout, Wind farm, Wind tunnel, East Van Alley, Wrecking ball.

### (a) Pieces with no credit
- Recorded audio: Railgun (4), Ten seconds thrust, Fireworks takes, Glass gunshot, Sonar ping, Window cabin, Train Ride cabin and pass-by. `docs/plans/release-ready.md` G1 and G2 already list these as open.
- Beer pour: everything (only in `beer/CREDITS.md`).
- Strangereal maps (Contour map, Window seat). G3 asks for a row.
- Fake Cash bill art. Washer's Ecce Homo.
- Buoy Business and Havoc adaptations (sea, flare, bokeh). Guess: these may be Tom's or a friend's projects; ownership is not stated.
- Narkowicz ACES curve.
- Storm Passage and Ponlai on Albedo and Flare stack.
- Page only: OSM on Albedo and Scramble crossing; Fog horn renders.

### (b) Credits with no licence or no link
- Akula submarine: no link, licence is "Used with permission".
- Online Sequencer arrangements and samples: no licence.
- RainEffect: licence not stated.
- Mimas mosaic: DLR terms to confirm.
- Fog horn renders: source licence unknown, no link.
- Duvel and Westmalle brand art: trademark note, no licence.
- Inigo Quilez: "Published formulas", not a licence.
- Swiss land and forest data: "Swiss federal open data", no licence link.
- Poly Haven on the page: one site link, no per-asset links (they are in the toy files).

### (c) Origin not determined
- `railgun/{shot,boom,impact,thrust}.mp3` (`railgun/src/sound/wind.ts:35`)
- `launch/thrust.mp3` (`launch/src/main.ts:2030`)
- `fireworks/sfx/*.mp3` (`fireworks/src/main.ts:1814`)
- `glass/gunshot.wav` (`glass/src/main.ts:286`)
- `sonar/ping.mp3` (`sonar/index.html:857`)
- `contour/strangereal.png` (`docs/toys/contour.md:145`)
- `window/src/ode.ts:1`
- `fakecash/bills/` (`fakecash/src/bills.ts:1`)
- Trainride clips: clip titles known, page and licence not (`trainride/src/sound/sound.ts:9,14`)
- Guess: `planetarium/icons/probes/*.webp`, the `*-toy.webp` photos, `shared/emblems/` are the project's own art.

### Annex: fix before the writings
Rows that name "Many toys", "Most 3D toys", "Toys with sound", "Every page", "Soup cauldron", "ShadyOS", "Star catalog" or "East Van" do not reach the toys they mean.

2026-12-14 fix pass (Tom: "Yes, fix them"): rows with a known source added to credits/index.html and CREDITS.md; uncommitted. Still open: recorded audio with unknown source (Railgun, launch thrust, Fireworks, glass gunshot, sonar ping), Fake Cash bill art, Buoy Business and Havoc code adaptations, Train Ride pass-by clip page, per-toy Used-in for generic library rows.
