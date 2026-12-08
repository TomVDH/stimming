# Planetarium (`planetarium`) plan

Status: active (Tom approved 2026-12-06) · Bean: `stimming-gp9l` (plan) · MVP bean: `stimming-aenj` · Epic: `stimming-f492`

## Context

Tom (2026-12-06) wants a space band, Out there (Daarbuiten): Star Chart for stars, Planetarium for planets and moons, Deep Field for galaxies and larger things. The sisters share a catalog kit in strict TypeScript (`shared/catalog/`: card, article, zoom rail, turn clock), ported from Star Chart. Planetarium is the kit's reference toy: its MVP proves the kit, then Deep Field follows, and Star Chart adopts the kit last.
Planetarium is an S tier toy (Tom, 2026-12-06), so the S tier size budget applies.

## Decisions (Tom, 2026-12-06)

| # | Question | Answer |
|---|---|---|
| 1 | Roster | The Solar System only. Far worlds (exoplanets) wait for a later pass; Deep Field may take some |
| 1b | Moons | Sub-views of their world, nested under expandable parents in the World ribbon (Tom, 2026-12-08) |
| 2 | Tap | The world's own weather: lightning and aurora where there is air, a storm oval on a giant, an impact crater on airless rock |
| 3 | View | True tilt, Sun from the side, the four stops of Star Chart. Zooming in swings the camera to the night side: the long lens is a backlit crescent, an epic quarter view after Christopher Nolan (Interstellar's Saturn shot) |
| 4 | Stack | True 3D on three.js 0.186.1 WebGPU and TSL, with three's WebGL2 backend as the fallback (as Cauldron and Beer pour) |
| 4b | Surfaces | Hybrid: a small real map per solid body as a guide, procedural detail and all motion on top; giants fully procedural |
| 4c | Star Chart | Stays on raw WebGL2. A study bean on a WebGPU port comes after the sisters |
| 5 | MVP | Earth with the Moon as its sub-view, and Saturn. Opens on Earth |
| 5b | Moon access | Both: tap a moon's point on the pull back, or expand its parent in the World ribbon and pick it inline |
| 6 | Card | Earth (⊕) beside the world at true scale; the figure slot shows the world's orbit |
| 3b | Saturn's long lens | A blade from afar: as the camera swings it also sinks toward the ring plane, so the rings close to a thin backlit blade. No ring particle field; the MVP needs no compute |
| 7 | Menu icon | Limb, from the Star Chart Villeneuve round (`icons/spike/starchart-1/limb.js`): a vast dark planet, its star rising at the edge. Deep Field takes the galaxy one from the same round (Edge) |

## The roster (full toy)

The tray holds worlds only, in four groups. Inside a group the order runs out from the Sun (my call: the order everyone knows).

| Group | Worlds | Their moons (sub-views) |
|---|---|---|
| Rocky | Mercury, Venus, Earth, Mars | Earth: the Moon. Mars: Phobos, Deimos |
| Giants | Jupiter, Saturn | Jupiter: Io, Europa, Ganymede, Callisto. Saturn: Mimas, Enceladus, Titan, Iapetus |
| Ice giants | Uranus, Neptune | Uranus: Miranda, Titania. Neptune: Triton |
| Dwarfs | Ceres, Pluto, Haumea, Makemake, Eris | Pluto: Charon |

Thirteen worlds, fifteen moons. The Sun stays Star Chart's. Comets and asteroids are out.
The full list to pick from, with every moon, far worlds and imagined worlds for later passes: `docs/plans/planetarium-roster.md` (bean `stimming-kpft`).

## Play

| Input | Does |
|---|---|
| Tap the world | From the full view inward only, near side only; empty sky does nothing. The world's own weather starts where the hand is (table below). A cap of 8 events at once; one more tap does nothing until one ends. Hover brightens the target; press and hold swells it, and the event goes on release |
| Drag | Turns the world a little, as Star Chart (up to 18 degrees, critically damped, eases home in about 2 s). The long lens holds still |
| Zoom (wheel, pinch, - and =) | One zoom through four stops: long lens, wide, full, pull back to x32. Star Chart's followers, notches, sticky stops and the house Zoom weight. The camera swings with it (below) |
| L | Glides to the next stop: long lens, full, wide |
| World (bar, W) | Opens the world tray: one ribbon, `shared/signal-tray.ts`, the groups above. [ and ] step worlds |
| Moons (bar, M) | Shows only on a world with a moon sub-view. Opens a short ribbon: the world first (the way back), then its moons. On the pull back, a moon's lit point answers a tap too, and the camera glides to it |
| Turn (T) | Real time (default; Tom, 2026-12-07: every visit starts there), ×5, ×10, ×25, ×100 of each body's base rate, as Star Chart. The time clock shows over the rail |
| Info (I) | The card in any view; a second i opens the article |

### The tap: each world's own weather

| Family | MVP body | A tap does |
|---|---|---|
| Rocky with air | Earth | A cluster of lightning flashes in the cloud deck at the tap (Gas giant's burst timing: 1 to 5 strokes, log-normal), and the aurora flares round the nearest pole: curtains that stand up off the limb |
| Banded giant | Saturn | A white storm oval spins up at the tap's latitude, then the jets shear it into a streak over minutes. Lightning flickers inside it |
| Airless, cratered | The Moon | A flash, a new crater with a bright ray splash, a short ejecta spray. The crater stays and its rays fade over minutes |

All flashes stay at 3 starts a second or fewer, soft, never a full-frame white (photosensitive safety).
Timing (my call): an event's bright phase (flash, spin-up, impact) is lively and ends within 20 s. Its slow tail (a storm sheared into a streak, crater rays fading) runs as drift at 30 fps. When the toy sleeps the tail holds where it stands, and it goes on at the next wake.

## The view

- **Tilt:** each axis keeps its true tilt and stays fixed in space, so the moons' orbits stay true. On the full view the eye sits in the orbit plane, where Saturn's rings open about 20 degrees. Uranus lies on its side. A moon sub-view tilts to its own orbit.
- **Light:** the Sun from one side. On the full view a terminator crosses the disc (about a 60 degree phase angle).
- **The swing:** the camera rides the zoom round the world toward the night side, and sinks toward the world's equator plane as it goes. Full: side sun. Wide: partway round. Long lens: backlit, about 160 degrees, so the world is a thin crescent and Saturn's rings close to a blade about 3 to 5 degrees open. The swing follows the same critically damped followers as the zoom, slow and heavy. Reduced motion jumps.

| Stop | Frame |
|---|---|
| Long lens | The Nolan quarter: a long focal length; a quarter of the disc fills one corner, dark, with a thin lit arc. Earth: the air glows as a ring, city lights on the night side. Saturn: far out, the rings a thin backlit blade across the dark crescent, their dark face showing (the dense B ring a black line, the thin rings glowing by passed light). A slow camera sway, half a percent of the view |
| Wide | The same limb, stepped back, partway round from the night side |
| Full | The whole world in side light, rings open, sky round it. The card plays here |
| Pull back (x32) | The world shrinks to a lit point; its moons show as lit points on their true orbits, with small names. The Moon at 60 Earth radii and Iapetus at 59 Saturn radii fit a wide stage |

Every visit opens at x32 and glides in to the full view (6.5 s, even S-curve), as Star Chart.
The turn: each body turns at its true sidereal rate, sped up by its own factor (Star Chart's `clockOf` rule: at ×10 one turn takes 60 to 120 s on a log scale). Venus and Uranus turn backward. The Moon keeps one face to Earth.
One clock per subject (my call): the body in view sets the factor, and its moons orbit on that clock at their true ratios. At ×10, Saturn turns in about a minute and Mimas laps it in about two; the Moon creeps round Earth. A glide to a moon eases the factor to the moon's own over the glide, as Star Chart eases a rate switch. A moon's shadow crosses its world's disc when the moon passes the Sun's line.

## The card and the kit

### The card (Planetarium's values for the kit's options)

| Part | Planetarium |
|---|---|
| Compare | Earth, `⊕`, at true scale beside the world. Earth always stands at the left and counts as 1: `⊕ 1 : 9.45` on Saturn, `⊕ 1 : 0.27` on the Moon. Earth's own card has none |
| Lines | The name in the world's colour; the type in plain words ("rocky planet", "gas giant", "moon of Earth"), then after the slash its place ("3rd from the Sun", "Earth I"); the Latin name where it differs |
| Rows | Radius, mass, distance: from the Sun in AU for a world, from its world in km for a moon |
| Units | R⊕, M⊕, km, AU, h, d, yr |
| Figure slot | The orbit mark: the planets' orbits as hairlines out from the Sun, on a log scale so all fit, this world's orbit lit and its dot in its colour. On a moon: its world at the centre, the moons' orbits, this one lit |
| Styles | Intro (default), Stamp, Caption, as Star Chart; the Stage Text Edge Rule |

### What Planetarium needs from `shared/catalog/` (bean `stimming-2gks`)

The port keeps Star Chart's logic. Only the star values become options.

| Kit part | From | Planetarium passes |
|---|---|---|
| `types.ts` | `starchart/facts.js` record | `CatalogFact`: id, name, type, place (the slash slot), latin, rows, wiki, colour, compare radius |
| `card.ts`, `card.css` | `starchart/card.js`, `card.css` | compare `{ glyph: '⊕', name: 'Earth' }`; the row keys on the card; `figure(id)` for the orbit mark; the units; `setView(view)` for the open sky of each stop |
| `article.ts`, `article.css` | `starchart/article.js`, `article.css` | Texts in the toy's `articles.ts`; fact rows, other names, two fun facts, the source row. Eggs and photos optional (none in the MVP) |
| `rail.ts`, `rail.css` | `starchart/rail.js`, `rail.css` | The stops and notches (full large; half and quarter small), the x32 pull back, tap to glide |
| `clock.ts`, `clock.css` | `starchart/clock.js`, `clock.css` | Each body's period in seconds; null keeps no time |

### Kit options for Deep Field (its session's request, 2026-12-06)

The kit serves both sisters, so these options land in the same port. Planetarium uses neither, and nothing above changes.

| Option | Rule |
|---|---|
| Compare glyph | `compare.glyph` takes a text character (`'⊕'`) or an SVG node. Deep Field passes a small drawn spiral for the Milky Way. `compare.name` stays a string. The ratio input is one number: the object's size in compare units. Both shapes stay circles |
| Clock units | `span()` and `elapsed()` climb past years to million and billion years, in plain words: `1 s = 3.8 million years · +120 million years`. No powers of ten. A null period keeps no time |

Deep Field's own values (a look-back line in the figure slot; size and distance in ly, Mly and Gly; mass in M☉) live in `docs/plans/deepfield.md`.

Not from the kit: the tray (already `shared/signal-tray.ts`), the tray glyphs, the orbit mark, the renderer, the weather, sound and eggs. These stay in the toy.
The kit is DOM and CSS only, so it fits a WebGPU toy and Star Chart's WebGL2 alike.

## How it is built

### Stack

three.js 0.186.1 WebGPU, TSL, strict TypeScript from the first commit (`planetarium/src/main.ts`, `tsconfig.json` copied from `fakecash/`). The importmap is Galaxy's block, word for word.

| Part | Rule |
|---|---|
| Backend | Copy Cauldron's rule (`cauldron/src/backend.ts`): WebGL2 on Firefox-based browsers, `?gl` and `?gpu` force one. The start deadline runs on drawn frames (`visibleDeadline`), 20 s as Beer pour |
| Fallback | Everything that must show (worlds, light, swing, shadows, clouds, air, weather) runs as meshes, TSL materials and texture passes, so both backends draw the same picture. The MVP uses no compute. Later compute extras (dense sparks, a close ring pass) step down to fewer instanced sprites on WebGL2. No WebGL2 at all: the still and one line |
| Ladder | `shared/detail.js`: pixel ratio, then effect buffers, then counts |

### The scene

| Part | Build | Seed |
|---|---|---|
| World | A sphere mesh; a TSL material: the guide map, procedural detail and relief, the terminator, night lights | Hybrid maps (below) |
| Clouds | A second shell just over the ground; its shadow falls offset on the ground near the terminator | Procedural |
| Air | Single scatter in the world's shell: Rayleigh, Mie, ozone; the rim glows when backlit | `shared/air.js` maths, ported to TSL in the toy under a K mark |
| Bands and storms | A flow-map texture pass (ping-pong, two phases cross-faded so the shear never winds up); jets by latitude; the storm as a Rankine vortex spiralling on angle and log radius | `gasgiant/map.js` (`jet`, `fbm`, the storm), Tornado alley's `spiralPt` |
| Rings | An annulus mesh; a radial profile as a 1D texture; light through the dark face; a fine grain that glitters in the shading; the planet's shadow on the rings and the rings' shadow on the clouds, both analytic | `gasgiant/sky.js` (`ringTau`, `ringShadow`, the planet's shadow) |
| Limb haze | A detached thin layer over the limb | `gasgiant/sky.js` haze |
| Moons | Sphere meshes at true distance; a moon's shadow on its world, analytic (a sphere occluder in the world's material) | |
| Lightning | Burst timing and soft flash patches | `gasgiant/bolts.js` |
| Post | Three's TSL post: bloom, tone map, grade, fine grain; a soft lens flare where the Sun shows past the limb | |

Seeds are copied as logic into TSL under K marks. A toy never imports from another toy.

### Surfaces (hybrid)

| Body | Source |
|---|---|
| Earth | Real guide maps: land and ice albedo, night lights. Clouds and weather procedural |
| The Moon | A real albedo and relief guide; craters and fine relief procedural |
| Saturn and other giants | Fully procedural |
| Later solid bodies | A real guide map each where a public-domain one exists (NASA, USGS) |

- Sizes: about 1024 x 512 webp per body, up to 2048 x 1024 where the long lens needs it (Earth, the Moon). The full toy aims under 5 MB, inside the S tier ceiling (7.5 to 10 MB).
- Each file needs Tom's yes (file, source, size, licence) before download, and a `CREDITS.md` row.

### Bar, settings, Dev

| Control | Content |
|---|---|
| Actions | World (the tray), Moons (only on a world with a sub-view), Turn, Info |
| Settings | Motion (Lively, Calm); the shell's Quality row |
| Sound | None in the MVP. Muted by default; no layers until Tom names them |
| Dev (`?dev`) | Camera POV rows (position, aim, focal length per stop, swing angle); exposure, bloom, grade; air, cloud cover, ring light |

Settings persist under `stimming.planetarium.<key>`.

### Frame loop

Lively on input, a glide, a swing or a weather event. Drifting at 30 fps (clouds, bands, the turn). Asleep 60 s after the last input, easing to a stop over 2 s. Hidden: the loop and the clocks stop. Reduced motion: no drift or sway, the zoom and the swing jump, taps answer more softly. Load reports with `stage()` and `buildSteps()`.

### Files

| Path | Holds |
|---|---|
| `planetarium/index.html` | The page; Galaxy's importmap; `<script type="module" src="./dist/main.js">` |
| `planetarium/src/main.ts`, `state.ts`, `backend.ts`, `qa.ts` | Boot, shared state, backend pick, test hooks |
| `planetarium/src/view/` | Camera, stops, swing, sway, gestures |
| `planetarium/src/world/` | Surface, clouds, air, bands, rings, moons |
| `planetarium/src/weather/` | Lightning, aurora, storm oval, impact |
| `planetarium/src/post/` | Bloom, grade, grain, flare |
| `planetarium/src/ui/` | Bar spec, tray glyphs, the orbit mark |
| `planetarium/src/facts.ts`, `articles.ts` | The card and article values, with sources |
| `planetarium/maps/` | The guide maps |
| `planetarium/src/README.md` | Required past about 10 files |
| `docs/toys/planetarium.md` | The toy doc, from the template |

## MVP (bean `stimming-aenj`)

Earth with the Moon as its sub-view, and Saturn. Saturn's moons show as named points on the pull back; their sub-views wait.
Each step is one thing Tom judges live in the pane, one visual change at a time.

1. **Scaffold and kit.** The page, the backend pick, the bar (World, Turn, Info), the tray with Earth and Saturn, grey spheres in side light. The kit lands in the same commit (bean `stimming-2gks`). Tom judges the card, the `⊕` mark and the orbit mark.
2. **The camera.** Four stops, the night-side swing, the sway, the glide in, the rail, L. Tom judges it in motion, on grey spheres.
3. **Earth's surface.** Guide maps (Tom's yes per file), relief, oceans with sun glint, night lights.
4. **Earth's air and clouds.** The air rim, the cloud shell and its shadows, the backlit crescent at the long lens.
5. **The Moon.** The sub-view, its map, crater relief at the terminator, its place at true distance on Earth's pull back, the World ribbon, the tap on its point.
6. **Saturn's bands and storm.** The flow map, the jets, the storm, the turn.
7. **Saturn's rings.** Profile, lit and dark faces, grain glitter, shadows both ways, the blade over the Nolan crescent at the long lens; the moons as named points.
8. **The taps.** Earth: lightning and aurora. Saturn: the storm oval. The Moon: the impact.
9. **Finish.** The turn clock; the article for the three bodies (text only; photos wait for Tom's yes per file); Dev rows; the frame loop, reduced motion, the ladder; both backends; the phone sizes.
10. **Docs and Lab entry.** The toy doc. The `toys.json` entry and the Lab tile are a menu change: their own bean and Tom's yes, after the menu session's series work (`stimming-gy43`). The tile's icon is Limb, moved from `icons/spike/starchart-1/limb.js` to `shared/menu/icons/planetarium.js` (its kit import becomes `./kit.js`).

Waits: eleven worlds, the other moons' sub-views, far worlds, eggs, sound, photos.

## Changes for the band plan (`docs/plans/outthere.md`, the band session's file)

1. Planetarium is S tier (Tom, 2026-12-06): the S tier size budget replaces "under 2.5 MB" for the sisters.
2. The sisters build on three.js 0.186.1 WebGPU and TSL with the WebGL2 fallback. Star Chart stays on raw WebGL2.
3. Follow-up beans for the band session: a Star Chart WebGPU port study (the compute features Tom wants, priced), and a Star Chart perspective camera study (free orbit, the surface shot).
4. Far worlds are out of Planetarium; Deep Field's plan may take some.
5. `toys.json` `tier: "S"` for Planetarium is Tom's, set when the entry lands.
6. The sisters' menu icons are picked (the band plan said "until Tom asks"): Planetarium takes Limb, Deep Field takes Edge, both from `icons/spike/starchart-1/`.

## Risks

| Risk | Answer |
|---|---|
| The kit port needs Star Chart's sources committed; `starchart/card.*` hold uncommitted edits today | Step 1 waits for that (band rule); the kit bean checks `git status` first |
| TSL `select()` hides shared maths in one branch | Use step and mix masks in vertex code |
| WebGPU start stalls in a hidden tab | `visibleDeadline`, as Cauldron |
| The night-side swing reads as a jolt | One target, critically damped followers, slow; Tom judges in motion |
| Earth looks like a texture on a ball | Guide maps under procedural relief, clouds with shadows, air rim; check at the long lens |
| Flashes harm a photosensitive viewer | 3 starts a second at most, soft patches |
| The shared tray fixes its options when the bar is built | The World ribbon is one fixed list of planets and moons. The existing tray supports its groups and needs no shared changes |

## My calls (Tom approved them with the plan)

1. Tray order inside a group runs out from the Sun.
2. Keys: W opens the World ribbon, M also opens it; [ and ] step planets.
3. Eight weather events at once at most.
4. Each moon follows its parent in the World ribbon; the selected body is the way back.
5. One clock per subject; moons orbit at true ratios on it.
6. Weather tails freeze while the toy sleeps.
7. The roster's moon picks (fifteen) and dwarf picks (five).
8. Guide maps about 1024 x 512; 2048 x 1024 for Earth and the Moon.

## Verification

- `npm run build`, then `npm run check`: 0 errors. Pure logic (stop maths, the swing curve, the orbit mark scale, the `⊕` ratio) gets `.test.mjs` files in `tests/`.
- Tom's dev server on port 8000 (never start one); the in-app pane at `http://localhost:8000/planetarium/`, and again with `?gl` and `?gpu`. No Playwright.
- 1280 px, 375 x 812, 812 x 375. Every control and gesture. Reduced motion. A hidden tab stops the loop. Idle sleep.
- The console stays clean at load and in play. `du -sh planetarium` stays inside the budget.
- Q1 to Q10 from `docs/plans/README.md`.
