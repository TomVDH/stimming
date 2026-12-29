---
# stimming-e74b
title: 'First-wave review: Tom''s asks and Q&A answers per toy'
status: in-progress
type: epic
priority: normal
tags:
    - toy:fireworks
created_at: 2026-12-13T10:07:06Z
updated_at: 2026-12-14T20:13:46Z
---

Master bean for the 2026-12-13 first-wave toy reviews (99 files in ____reviews).

Plan doc: https://claude.ai/artifact/9DwUearzcfPBdTPY6rVgo4 (asks per toy, themes, order, Q&A tab).

How to use: each toy below has Tom's asks from his review and his answers to five questions. A local chat takes one toy section, makes a bean under this epic, and does the changes.

Decisions (Tom, 2026-12-13):
- Cut-list toys whose reviews ask for real work go to main (22 toys).
- Tornado alley and Gas giant dive performance spikes are a separate track, after this plan.

## Toys

### Window seat (`window`): verdict rework

Asks: remove hold B to breathe; St Elmo's fire only rarely; shared time-of-day slider with icons for 5 times of day, replacing the chevron dropdown; accelerated real time for slow TV; Dim moves to the help card; shade sits in a groove in the frame; fix the wing light; share the cloud cover and sky scattering; revise the apocalyptic easter eggs; cozy flight ends after a while, also after reload; wing wobble outside big storms too; more accurate Vancouver lighting; gentle turn back toward the ocean at the boundary; redo the storm slider and lightning flashes; the rocket stays visible at the end of its animation and its smoke is lit for the time of day.

Answers (Tom, 2026-12-13):
1. Time-of-day icons: a generic, reusable set (Tom). Five main notches: dawn, day, afternoon, dusk, night. Golden hour and blue hour are two sub-notches either side of dusk, not main icons. This is a shared Signal control: its own bean, Tom's yes before the edit (hard rule 3).
2. Accelerated real time: x20.
3. Apocalyptic easter eggs (Fireball, Impact): all stay, may be redeveloped.
4. Storm: random, plus a tap.
5. Wing light: no cursor follow. Realism.

Bean: stimming-ontp (stock taken, plan written; waiting for Tom's go).

### Pressure washer (`washer`)

Asks: stateful loading; many more backgrounds incl. own photo, scanned by script for bump and edges; 15 themes with 10 rotations each; Bad Jesus fresco easter egg; gobo light on floor or wall; ambient birds and distant lawn mowers; leaves blow away when spraying near; more spray heads; small PBR and colour pass on moss lines; small refinement of water and dirt mixing. Sound is good.

Answers (Tom, 2026-12-13):
1. Themes: boat deck, tropical boardwalk, 1950s boardwalk, cathedral stained glass, church or crypt floor, fresco, modern street sidewalk, kitchen floor, carpet deep clean, and more to propose up to 15.
2. Own photo scan (proposal accepted by Tom): in the browser, no upload; luminance to height, Sobel edges for grout and cracks, grime map from low-frequency darkness plus edge nearness; same photo gives the same result.
3. Spray heads: oval, chevron, line or fan, dot, and more kinds.
4. Fresco easter egg: yes.
5. Gobo light: yes, from the shared gobo effect (Leaf shadows is pending its fidelity upgrade).

### Train Ride (`trainride`)

Asks: stop and idle sounds; more variety and ramp in sound; the whine only at or near top speed; idle hum at stations; intercom messages; slow TV notice; cheap fidelity upgrade of stations and objects; passing-train night window glow; Star Chart filmic filters and tone mapping (shared with Border Run); Frietkot silhouettes on platforms; fix train not auto-starting; revise express mode across Train Ride and Border Run; one Fable-led pass on all recurring geometry, as an index contact sheet.

Answers (Tom, 2026-12-13):
1. Intercom: German-style announcements, "Nächste Station", "Wir kommen in X an", and similar.
2. Slow TV notice: perhaps a pre-game notice; form not decided.
3. Express mode: rushes through all stations without stopping, keeps going.
4. Routes: no further routes.
5. Contact sheet order: Claude decides.

Bean: stimming-z6v5. Done: calm-mode start, whine near top speed only, stand hum.

### Fireworks (`fireworks`)

Asks: better sound travel and cuts (Tom delivers); animated previews in the tray for all shell types; shape fireworks rare in full show; gentle pass on barges and water (shared?); explosion and flares as shared candidates; semi-flagship; more interaction; 10-minute timeout (slow TV); distant water, thunder; remove the sky monster and its firework (keep the thick orange one); a city firework; five environments with similar silhouette and fidelity; easter eggs.

Answers (Tom, 2026-12-13):
1. Environments: a waterside cityscape (Albedo outline perhaps); a mountain village overlooking a wide range, fireworks between distant mountains; rolling hills with a distant city. Others open. Proposal for the fifth: a frozen lake at New Year, the show reflected in ice.
2. City firework: bursts reflect in skyscraper glass; office windows and lights dim gradually and realistically as the show goes on or grows.
3. Sound: a separate epic for this toy's sound.
4. Interaction: options proposed (see thread, 2026-12-13): click the sky to launch a shell; build a show from the tray and fire it; a finale dial; switch vantage points.
5. Flares: Fireworks' lens flare (streak and ghosts, slots for the strongest bursts, `fireworks/src/main.ts` makeFlares) maps closely to shared `flarePass` in `shared/flare.js`. Move by FX lab compare; keep Fireworks' look as a preset.

### TV tree (`tvtree`)

Asks: real TV buzz and channel sounds; better zoom (hover rim light, scroll onto a set, click switches channel); full Fable pass on tree, bushes, lantern and sets; two more stylistically different, ominous trees; more easter eggs; synced programmes light the background; calmer, less sensitive drag; diegetic remote or a clean bar with the standard icons.

Answers (Tom, 2026-12-13):
1. New trees: a True Detective-like one in a corn field, American gothic; a second one Tom knows (to name).
2. Controls: probably diegetic. Proposals in thread.
3. Programmes: already loaded. Confirmed in git: `bde5255f8` runs only the new programmes; programmes 132 to 154 landed under `stimming-7i4b`.
4. Sounds: Tom sources them: TV on and off, TV noise, wind, hum.
5. Easter eggs: Claude proposes (see thread).

### Rose window (`rosewindow`)

Asks: shared light effect; church furniture; more temples and architectural contexts incl. sci-fi, all about light and faux global illumination; three camera angles per theme, 8 themes; better bar; easter eggs; more interaction; max lighting upgrade.

Answers (Tom, 2026-12-13):
1. Themes: a Parisian café with stained glass; fewer than 8 is fine. Proposal in thread.
2. Furniture: benches (pews), sconces, and similar.
3. Interactions: candles; moving the sun exists already.
4. Faux GI as a shared effect first: yes.
5. Easter eggs: Claude proposes (see thread).

### Railgun (`railgun`): verdict keep

Asks: small PBR pass on terrain and gun; the comet trail stays behind it on explosion; distant volumetric clouds with light extinction; redo the splinter fragments; remove salvo mode; finish and promote the enemy ship; the bow shock fits the rock and does not crash behind the mountains; rewind lifts the scene back up if cheap; shared time of day; feed shared modules both ways.

Answers (Tom, 2026-12-13):
1. A quick first pass on the open asks (salvo out, trail, bow shock) before its long session: yes.
2. Enemy ship: its own mode.
3. Rewind lifts the scene: only if cheap.
4. Distant clouds: borrow Window seat's storm cells (Railgun `cellmarch.glsl`, clouddeck layers).
5. Time of day: move to the shared module.

Railgun: Bean: stimming-5djl. Stock taken and plan written (2026-12-13). Nothing built.

### Soup cauldron (`cauldron`)

Asks: fix the soup of the night menu; stateful loading; varied ingredients on spawn; bake what can be baked; redo the floor; expandable tray per category (as Planetarium); better fire and bubbling sounds; a final pass on the soup shader (name: soup shader, reusable); test every ingredient; 15 more ingredients (zany, forbidden, toy references); flame colour per ingredient; more easter eggs per ingredient; refine the rim specks.

Answers (Tom, 2026-12-13):
1. Soup of the night menu: fix it into the new tray.
2. 15 ingredients: Claude proposes the list. Proposal: copper salt (green flame), table salt (yellow), lithium (red), potassium (lilac), boric acid (bright green), rubber duck, glow stick, lava lamp blob, a TV tree set, a snow globe, a googly eye, a marble, a gold coin, a black hole marble (forbidden), a jar of fireflies.
3. Soup shader to shared: after the final pass.
4. Flame colours: real chemistry, forbidden ingredients playful.
5. Ingredient testing: a checklist run first, then Tom signs off.

Soup cauldron: Bean: stimming-9i36. Stock taken and plan written (2026-12-13). Nothing built.

### Fire (`fire`)

Asks: more than a tech demo; better scene or fire; things to burn; fire study in all its destructive glory; keep the salts; add petrol, water, steam, caesium and more pourables; camera further out; smoke collects on surfaces; different lighting.

Answers (Tom, 2026-12-13):
1. First focus: scene and burnables.
2. Pourables: add thermite, magnesium, alcohol and flour (dust flash).
3. Burnables: all, from a tray (logs, paper, a chair, a toy house).
4. Lighting: night campfire.
5. Renderer: stay on WebGPU.

### Caustic pool (`pool`)

Asks: 10 pools with different decors; shared time of day and water surface; caustics become a shared FX module; PBR leaves and twigs, more debris; more drop-in objects incl. things that dirty the water (paint); keep the good night shading per pool; a tray for objects and pool types; better, freer orbit camera.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Pools: villa, hotel rooftop, municipal, lido, natural rock, indoor spa, koi pond, fountain, kiddie pool, abandoned.
2. Water dirtiers: paint, ink, mud, leaves, oil.
3. Order: shared caustics card first (Pool as reference), then the toy.
4. Camera: free orbit with limits.
5. Time of day: full shared day cycle.

### Contour map (`contour`)

Asks: geography and map-reading edu; water above and below interact, rivers form; cursor size and more modes in a better menu; zoom out to continent or sphere, zoom in for detail; make your own continent; rare Strangereal default as an easter egg (rights acknowledged); better water; scientific map colours; forbidden features.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Strangereal egg: yes, with a credit line in the help card and CREDITS.md.
2. Sphere: smooth zoom out to a globe.
3. Colourings: hypsometric (elevation tint), bathymetric (sea depth), slope, geology.
4. Forbidden features: seed lava, meteor craters, flood the world.
5. Edu: map-reading cards (catalog kit).

### Dijkstra (`dijkstra`)

Asks: bake the maps (folder too big); redo the water shader; slower default run; object tray for algorithms with info and article cards; more play; more varied shuffle; pick a city; a more impressive effect; at least 20 line-glow styles from radical, skeuomorphic, toon, explosive, beautiful, technical to minimal.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Cities: 8 real cities, baked.
2. Glow styles: Claude proposes the 20.
3. Default speed: about 4x slower than now.
4. Tray: Dijkstra, A*, BFS, DFS, greedy best-first.
5. Play: set start and end, block roads, race two algorithms.

### Prism (`prism`)

Asks: better glass and light blending; wireframe mode back as a bar control; scientific view modes; full sound redo; lamp redesign; refine edge lighting; edu and article content; preset light experiments.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. View modes: spectrum graph, wavelength false-colour, ray paths (the wireframe), refractive index per glass.
2. Sound: soft glass tones pitched by wavelength, no clicks.
3. Lamp: a slit lamp on a lab bench, matte black with a brass knob.
4. Presets: Newton's two prisms, white light recombined, total internal reflection, rainbow drop, dispersion by glass type.
5. Edu: one card per experiment, one short article on dispersion.

### Oscilloscope (`scope`)

Asks: hint text further left; realistic default abilities; sound auto-lowers to near mute after 5 s idle (not in hidden synth mode), fades back; less ghosting on some CRT colours (teal stays default); epilepsy access for the hidden synth; shift and scroll lowers all volumes but the hovered one; faint glare or rare ambient motion; glitches and shorts; dustier; elegant warning for high-pitched noise and wobbly music approximations; normalise volume; small CRT shader refresh; controls go diegetic or the bar is redone.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Abilities: timebase, volts per division, trigger level, X-Y mode, two channels.
2. Controls: diegetic knobs on the scope front replace the toy controls in the bar.
3. Idle volume: down to 5% after 5 s, fades back on input.
4. Glitches: a rare flicker or short, about once every few minutes.
5. Its loud-sound warning becomes the shared one.

### Sonar (`sonar`)

Asks: normalise the ping (too loud); accent colour red to match the display; bigger top-left text; find the game, realistic and a bit creepy; better sounds; military, science and steampunk styles; two-panel screen integrating the circular display with the band sonar; loud-noise access warning.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Game: find a sunken wreck by ping and bearing, with an occasional creepy contact.
2. Styles: military first, then science, then steampunk.
3. Panels: circular sweep left, depth band right.
4. Creepy, no jump scares.
5. Sound: softer, normalised ping with real-sounding echo returns.

### Bubble wand (`bubbles`)

Asks: small bubble trail on move; real bubbles on hold; big bubble on hold in place, bigger with gentle motion; bubble types from evil and forbidden substances, each with its own background and wand; sound; pop particles; PBR bubbles against the background; bubbles drift in z and leave screen drips when they pop by the camera (shared module).

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Substances (6): mercury, tar, liquid gold, squid ink, blood-red syrup, nitrogen fog; own wand and background each.
2. Screen drips: a shared effect.
3. Sound: soft breath on blow, glassy pops pitched by size.
4. Depth: bubbles drift up to about 3 m before popping.
5. Controls: move, hold, hold-in-place replace the current scheme.

Bean: stimming-y91w. Stock taken, plan written; nothing built.

### Fake Cash (`fakecash`)

Asks: internal toy, Lab or password only; money effects and backgrounds; at least 10 interactive dioramas (mattress, pallet explosion, burning, out the window and more); public version uses a generic fake note.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Access: Lab only, no password.
2. Dioramas: mattress spread, pallet explosion, burning pile, out the window, money gun, briefcase, bathtub, vault, fan blowing, shredder.
3. Public note: a plain generic bill, no real currency look.
4. Sound per diorama.
5. One page with a diorama tray.

### Frietkot (`frietkot`)

Asks: fix fryer smoke clipping; small geometry pass; window shaders; silhouettes need a bench or lab, match the character ropes, no cut-offs; voice; vehicle pass, the bus passes the camera again with sound; sound revision, fry sizzle far too loud; lighting on bike racks and bikes; church tower clock ticks ahead; shared clouds; rework the sign style.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Voice: short murmured orders and the cook's call, sim-speak, no real words.
2. Silhouettes: the character rig from the silhouette work, matched to the ropes.
3. Sign: hand-painted enamel look.
4. Sound order: fry sizzle, then the bus pass-by.
5. Slow TV with a 10-minute timeout.

### Beach walker (`walker`)

Asks: better wind sound; shared flares; keep and reuse the water and wet sand terrain effects; no step sounds unless less beepy; random background on load; time-of-day slider via shared module; small walker model refresh; fix bad ocean aliasing; small fidelity upgrade; cirrus variety; run longer (10 minutes max); fix noon colour crush of sun and clouds; new cloud module as a spike; weather; a lantern at night; try precipitation modules; establish cost.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Weather: drizzle, fog, wind gusts, clear sunset.
2. Backgrounds: 4 coast types, random on load.
3. Lantern hangs from the walker's front at dusk and night.
4. Shared clouds (spike), shared flare, shared time of day.
5. Budget: under 2.5 MB, 60 fps on a mid laptop.

### East Van Alley (`wires`)

Asks: slow TV parade piece; needs sound; shared time of day and clouds; slightly less wire bob; more easter eggs and micro interactions; PBR and model pass on all; power poles go into the library for reuse; a tree bottom left; 10-minute timeout.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Sound: distant traffic, crows, light rain hiss when wet, wire hum.
2. Micro interactions: tap a lit window to toggle it, startle the crows, drag to sway the wires.
3. Easter eggs: a raccoon crosses at night; a rare power outage blacks out the block.
4. Power poles: a shared props library (new kit in `shared/`, its own bean).
5. Tree: a scruffy maple, bottom left.

### Ten seconds (`launch`)

Asks: smoke plume upgrades for lift-off and exhaust; add a jellyfish; segue with Railgun and the ascent toy; higher fidelity and shared sky, clouds, scattering; revise the flare; fix stage-separation ejecta.

Answers (Tom, 2026-12-13):
1. Segue with Railgun and the ascent toy: not yet.
2. Jellyfish: the twilight plume effect at dusk launches.
3. Flare: shared flare, Lens Sim model.
4. Adopt shared sky, clouds and scattering.
5. Ejecta: debris tumbles and falls away lit.

### Neon Hum (`neon`)

Asks: standard messages that write themselves when idle or on reset, incl. "HELLO FROM KOMODO"; wall texture and light upgrade, 10 more walls; better colour, intensity and thickness controls; higher res by default; quieter, redone sound; easter eggs.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Messages: OPEN LATE, NO VACANCY, STIMMING, GOOD NIGHT, HELLO FROM KOMODO.
2. Walls: brick, wet brick, concrete, tile, corrugated metal, wood panel, glass block, marble, plaster, poster wall.
3. Colour, intensity and thickness in a tray.
4. Hum: soft 50 Hz transformer buzz, much quieter.
5. Easter eggs: a flickering letter to tap and fix; a moth circling the brightest tube.

### Soap cutting (`soap`)

Asks: a full Fable ASMR refactor; prepare for it; the current version will not live long.

Answers (Tom accepted Claude's picks, for later, 2026-12-13):
1. Scope: models, materials, cut physics and sound, one session.
2. Timing: after the first wave of big toys.
3. Prep: Claude writes a short spec from the notes.
4. Keep the current page until then.
5. Soaps: glycerin, olive, layered, with embeds, crunchy dried bar.

### Morpher (`morpher`)

Asks: upgrade to a raymarched liquid-metal metaball shader Tom pasted, same principles as the toy.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Licence check first; if unclear, write our own in the same spirit.
2. Credit the author in CREDITS.md and on the attributions page.
3. Add as a mode first; default if it wins.
4. Keep the cursor pull.
5. Colours: copper, gold, chrome, oil-slick, obsidian.

### Glass (`glass`)

Asks: small PBR and fidelity upgrade; better muzzle flash; at least 6 more glass types with diverse responses, own frame and shatter; background that changes per type; stylistic realism.

Exists today: Tempered, Laminated, Stained, Armored, Ribbed, Sugar, Rainbow, Brick, Window, Shuttle; tools Gun, Hammer; Rewind.

Answers (Tom, 2026-12-13):
1. New types: wired, frosted, bottle glass, plus 3 more not in the list above (to propose).
2. Muzzle flash: from the real gun, which exists already; improve it.
3. Background per type: a matching room scene.
4. Look: high-speed footage, optional slow motion.
5. Slow-motion shatter replay: yes.

### Galaxy (`galaxy`)

Asks: better UX; cluster grows more on longer hold; throw it; fewer trails by default; fix orange and grey hard-edged shading; pass on all objects and add more; zoom out further and in closer; expand what the functions do; close out after.

Exists today: Star, Binary star, Black hole, White hole, Wormhole, Comet, Cosmic string, Dark nebula, Dark well, Nebula, Globular cluster, Pulsar, Magnetar, Red giant, Supernova, Kilonova, Gamma-ray burst; fling and throw.

Answers (Tom, 2026-12-13):
1. Thrown clusters merge with tidal tails.
2. New objects: the four proposed (black hole, nebula, globular cluster, pulsar) all exist. Pass on the existing objects instead; new ones to propose.
3. Zoom: out about 3x, in to single stars.
4. UX: hold to grow, flick to throw (fling exists; tune it).
5. Done after this pass.

### Kaleidoscope (`kaleido`)

Exists today: Mirrors, Triangle, 12; bead and shard content.

Answers (Tom, 2026-12-13):
1. Tray of 10: 5 object chambers (beads and shards exist; add flowers, sequins, liquid oil) and 5 colour sets.
2. Icon: eyepiece view of one six-fold pattern.
3. Bar: rotation and mirror count only.
4. A real rendered object chamber.
5. Done after this.

Bean: stimming-y29z. Done: Turn slider, Chamber tray with 6 chambers and 5 colour sets; icon left for an icon round.

### Lava lamp (`lava`)

Exists today: colours Classic, Bubblegum, Ember, Glacier, Ink, Sea, Slime, Violet.

Answers (Tom, 2026-12-13):
1. Far view: a dim bedroom at night, glow on the walls.
2. About 20% taller.
3. Finishes: chrome, brass, matte black, glitter (check against current finishes first).
4. Forbidden fillings: mercury blobs, glow-in-the-dark, galaxy swirl, molten gold.
5. Slow TV, 10-minute timeout.

### Pendulum wave (`pendulum`)

Answers (Tom, 2026-12-13):
1. Skins: glass, oak, brass; forbidden: lava, void, plasma (wood and void appear in the code already; check before building).
2. Backgrounds: dark gradients, a lab, a night garden.
3. Swing selection: a tray with animated previews.
4. Random skin on load.
5. Sound: soft tick per ball, pitched by length.

### Fruit slice (`fruit`)

Asks: hold to squeeze out seeds and juice; fix half-slicing, surface collision and side profile; background per fruit; more interactive; make people thirsty; at least 10 more fruits.

Exists today: avocado, blood orange, coconut, dragon fruit, fig, kiwi, lemon, mango, mangosteen, orange, papaya, passion fruit, peach, pomegranate, rambutan, starfruit; Slice, Squeeze, Flick.

Answers (Tom, 2026-12-13):
1. 10 new fruits: watermelon, pineapple, banana, cherry, grapes, lychee, durian, jackfruit, persimmon, grapefruit.
2. Background per fruit: beach, night picnic, market stall, rotating.
3. Juice: generous, with drips and pooling.
4. Extend Squeeze; add spearing pieces on a fork.
5. Pea pod borrows Fruit slice's PBR.

### Duplicates resolved (2026-12-13)

Tom flagged proposals that repeated existing content. Every logged toy was re-checked against its source labels and ids. These replacements supersede the answers above; Tom asked for them to be resolved.

| Toy | Already in the toy | Replacement (new only) |
| --- | --- | --- |
| Soup cauldron | duck, coin, eye, hole (black hole), magnet, prism, moon, star, candle, egg, chilli | The 15: copper salt, table salt, lithium, potassium, boric acid, glow stick, lava lamp blob, TV tree set, snow globe, marble, jar of fireflies, honeycomb, sea urchin, tin soldier, die |
| Galaxy | black hole, nebula, globular cluster, pulsar, fling and throw | New objects: quasar, protoplanetary disk, brown dwarf, rogue planet. Tune the existing fling, don't add a throw |
| Glass | Tempered, Laminated, Stained, Armored, Ribbed, Sugar, Rainbow; the gun | 6 new: wired, frosted, bottle, mirror, crackle, borosilicate lab glass |
| Prism | Spectrogram, Wireframe, flame-test elements, lasers, lenses, mirrors | View modes: wavelength false-colour, refractive index, polarisation, intensity heatmap. Wireframe gets a bar control, no rebuild |
| Dijkstra | Dijkstra, A*, BFS, DFS, Greedy | Tray holds the five; add bidirectional Dijkstra |
| Neon Hum | Brick, Concrete, Tile, Steel, Foam, Sequins walls | 10 new walls: wet brick, wood panel, glass block, marble, plaster, poster wall, velvet, cinder block, pegboard, cork board |
| Kaleidoscope | bead and shard chambers | New chambers: flowers, sequins, liquid oil, feathers, mica flakes |
| TV tree | crows in the scene | Easter egg (c) becomes an owl that lands on the tallest set |
| Contour map | Hypsometric colouring; sea flooding where land drops | Colourings: bathymetric, slope, geology. Forbidden: drain the oceans instead of flood the world |
| Pressure washer | Deck, Patio, Pool, Mosaic surfaces; Fan head | Boat deck reworks the existing Deck; Fan stays; the other themes and heads are new |

Checked and not duplicates (earlier keyword matches were false): Caustic pool paint and ink (the match was a painted beach ball), Oscilloscope channel and trigger (audio internals), Fireworks city (no city scene). Not yet verified: Pendulum wave wood and void skins, Lava lamp chrome finish, Sonar wreck, Rose window sci-fi. The local chat checks these before building.

### Pea pod (`peapod`)

Exists today: one pea pod with peas.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. New squeezables: edamame, broad bean, sugar snap, a chilli that squirts, a grape that pops.
2. Tactile action: pinch-pop the peas out one by one, with a roll.
3. Stays its own toy; borrows Fruit slice's PBR.
4. Rethink: a garden tray of pods to harvest.
5. Leave as is until then.

### Pin art (`pins`)

Exists today: Chrome and Anodised finishes.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Cursor sizes: small, medium, large, a hand, a fist.
2. Keyboard: typed letters press into the pins.
3. Back shading: brushed brass, a different metal from the front.
4. New finishes: copper, matte black, wood dowels.
5. Keyboard hint waits for the shared tooltip module.

### Ink Water (`ink`)

Exists today: Backlit and Dark field lighting; Still and Drift water; Drop, Mixed, Weight.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Dark field is the default.
2. Forbidden liquids: liquid metal, glowing plankton, black oil, starlight.
3. Keyboard: each key drops a new colour.
4. Tanks: tall column, wide aquarium, round flask.
5. Icon: one ink plume in a glass.

### Smoke ring cannon (`vortex`), to be renamed Smoke laser slice

Exists today: Laser, Sheet, Scan, Pair, Collide, Breakup; Red, Green, Blue beams; Haze, Dense.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Rename now.
2. Stack tray of 12 smoke patterns: ring, double ring, puff, stream, thrower, muzzle blast, exhale, soft cloud, spiral, mushroom, vortex train, jet.
3. Smoke lingers about 3x longer, in wisps.
4. New beams: white and amber.
5. Keep Pair.

### Wind map (`windmap`)

Exists today: Globe, Flat, Hemisphere, North, South; Pressure, Heat, Dye, Silk, Trails, Particles.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. New modes: humidity, jet stream.
2. A true 3D globe replaces today's Globe.
3. Earth wind pattern: trade winds and westerlies as a guide layer.
4. Scroll sizes a cyclone first; swirl after.
5. Science series.

### Wind tunnel (`windtunnel`)

Exists today: Wing, Plate, Cylinder, Duck, Teapot; Smoke lines, Torn smoke, Glow, Grain.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. New shapes: car, cyclist, bridge deck, building, golf ball.
2. Puff becomes a short smoke-dye pulse you can trace.
3. Flow: true to form at a glance, not a solver.
4. Colours: muted blues on dark; lines fade away from the object.
5. 3D isometric: a note, not a bean.

### Schlieren candle (`schlieren`)

Exists today: sources Candle, Cup, Iron, Match; Knife, Filter, Sensitivity.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. 11 new sources (15 total): hand, hairdryer, soldering iron, kettle spout, light bulb, ice cube, lighter, incense stick, breath, hot pan, frozen spoon.
2. Click-to-pulse becomes a soft draught that bends the plume.
3. Relight: hold on the wick about 1 s.
4. Scope filter: faint vignette, reticle, slight colour fringe.
5. Heat patterns: steady, flicker, gusty, convection cells.

### Sorting sounds (`sorting`)

Exists today: 17 algorithms (Bubble, Insertion, Selection, Merge, Quick, Heap, Shell, Radix, Cocktail shaker, Gnome, Comb, Bitonic, Odd-even, Odd-even merge, Cycle, Pancake, Stooge).

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Final chime at a fixed speed; the last bar's tip sparkles.
2. Bars dim to about 70% after spawn, like neon tubes; hover brightens, slow fade.
3. Cards: one info card per algorithm; articles on big-O and stability.
4. Forbidden colours: ultraviolet, infrared, void-black, rare on load.
5. No new algorithms.

### Ferrofluid (`ferro`)

Exists today: kinds Fluid, Ink, Oil, Magma, Alien, Drip; Field.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Replace the 6 kinds with real looks: oil-based, water-based, silicone, high-viscosity.
2. Rim light behind the dish.
3. Camera: low three-quarter angle.
4. Play: drag a magnet underneath, two magnets, a sculpture mode.
5. Tray of dishes and magnets; PBR pass.

### Domino Day (`domino`)

Exists today: Line, Spiral, Rings, Star, Heart, Sun, Grin, Tower, Three rows, Five rows, Picture, Yours, Steel ball.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Stage: dark warm wood, soft studio light, PBR.
2. No auto tower at the end of a run.
3. Density slider per tool; higher cap for your own picture.
4. Camera: zoom out about 2x, small pan.
5. Collision physics pass.

### Chladni plate (`chladni`)

Exists today: sand patterns, Scatter.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Plates: square, circle, guitar body, violin body.
2. Only physically real patterns.
3. Colours: sand stays; add salt on black, copper filings.
4. Play: bow along the edge; tap to change the note.
5. UI moves to the shared tray.

### Googly eyes (`eyes`)

Exists today: circle and triangle shapes.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Shapes: square, hex, octagon, star, heart, oval.
2. Shuffle: 3 to 300 eyes.
3. Sizes: tiny to plate-sized.
4. Colours: 12 irises; rare cat and goat pupils.
5. Nothing else.

Bean: stimming-yl0f. Done: all five; variety comes on Shuffle, the first deal stays classic.

### Beer pour (`beer`)

Exists today: Westmalle, Chimay, Pauwel Kwak, Lindemans; Real and Neon looks; Fizz, Foam time, Sip.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Flagship sub-project: spec first, then its own epic.
2. First focus: foam and pour physics.
3. New beers later, checked against the four.
4. Own sound epic.
5. Stays on main during the build.

### Border Run (`benelux`)

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Stays alpha; Train Ride notes carry over (announcer, tunnel and station rush).
2. Sweep its open beans into one list first.
3. No new features until that list is done.
4. Shared time of day with Train Ride.
5. One session after Train Ride's pass.

### Bread Machine (`broodsnijder`)

Exists today: 16 loaves (Tin, Baguette, Stone rye, Baeksulgi, Balloon, Clockwork, Ghost, Gold bar, Ice, Jelly, Lava, Magnet, Moss, Party, Quiet, Sponge); reel and camera cuts.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Own session; gather existing beans first.
2. First focus: cut and bag motion feels mechanical and real.
3. No new loaves; refine the 16.
4. PBR on crust and crumb.
5. Reel and camera cuts stay.

### Car wash (`carwash`)

Exists today: paints (Black, Cherry, Pearl, Teal), Strange and Strange next.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Own session; interior first: dashboard, seats, wet glass from inside.
2. Each run differs: brush colours, foam colour, light, one strange event.
3. Models and PBR on brushes and gantry.
4. Sound: rumble, brushes, water on the roof.
5. Overt strange runs about 1 in 5.

### Cloud chamber (`chamber`)

Exists today: sources Beta, Cosmic, Mantle, Shower; Magnet.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Visual overhaul: black felt base, side light, real vapour trails.
2. Sound: soft Geiger tick per track, muted by default.
3. Cards per particle (alpha, beta, muon, electron shower); one article on cloud chambers.
4. Stack tray replaces the bar.
5. New sources: alpha (radon sample), a banana.

### Lonely light (`crossroads`)

Exists today: 25 country and city signal styles.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Scenes: rain-soaked crossing, snowy country road, empty city at 3 AM, desert junction.
2. Toy: hold the button and the light obeys.
3. Lens shader pass, bloom in fog.
4. Scene follows the signal style's country.
5. Sound: relay click and rain.

### Dichroic glass (`dichroic`)

Exists today: Coating, Height.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Shader: angle-shifting thin-film colour; soft floor caustic.
2. Scenes: sunny window sill, dark studio with one spot, gallery plinth.
3. Colours: cyan and amber, magenta and green, rare forbidden glow-in-the-dark.
4. Sister toy Infinity mirror (surreal mirror box), Lab first; its own bean.
5. Easter egg: the light spells a hidden word on the wall at one angle.

### Döner (`doner`)

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Own session, big iteration.
2. First: meat model, PBR, a real-feeling cut.
3. Station: spit, heater, tray, cutting board, counter.
4. Toppings: lettuce, tomato, onion, red cabbage, cucumber, chilli, garlic sauce, samurai sauce.
5. End: wrap in pita or durum, then eat it.

### Fidget board (`fidget`)

Exists today: Shuffle.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Skeuomorphic Signal Stim buttons.
2. Parts: toggle, rocker, rotary knob, slider, push button, D-pad, keyswitch, bead roller.
3. Own click sound per part.
4. Materials: soft rubber, anodised metal, glossy plastic.
5. Shuffle gives a new layout per press.

### Gas giant dive (`gasgiant`)

Exists today: Dive, Entry burn, Crush, Depth, Layer, Crack jolt, dev values.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Flagship candidate; alpha until the performance spike ends.
2. Nothing new until then.
3. After the spike: full pass on entry burn, crush, depth layers.
4. Own session.
5. Hide dev values from the bar.

### Crinkle foil (`foil`), renamed Crinkler

Exists today: Silver, Gold, Holographic foil; Creases.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Rename to Crinkler.
2. Materials: tissue paper, newspaper, baking paper, cellophane, crisp packet, bubble wrap, paper bag, leaf, linen, silk.
3. Own crease physics and sound per material.
4. Gestures: scrunch, smooth out, tear.
5. Material tray replaces the bar.

### Flare stack (`flarestack`)

Exists today: 10 camera shots (C1 to C4, K, T, V1 to V4).

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Slow TV, 10-minute timeout.
2. Test bed for the ocean shader card.
3. Drives weather and atmosphere via the shared day cycle.
4. Camera auto-cycles the 10 shots.
5. Sound: wind, sea, the flare's roar.

### Glowworm cave (`glowworm`)

Exists today: one cave; Drift.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Icelandic blue ice: a translucent ice-cave section.
2. A random tunnel network to float through.
3. Easter eggs: a starry glade with aurora and comet; strange ones: a giant eye in the rock, a breathing cave, glowworms that spell a word.
4. Dev mode: particle count, glow, drift speed, fog.
5. Water shader pass.

### Harmonograph (`harmono`)

Exists today: colours Coral, Mint, Violet, White; Light.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. UX: drag each pendulum directly; flick strength sets the swing.
2. Sound: soft sine pair at the two frequencies, muted by default.
3. Themes: ink on paper, green CRT, blueprint, chalk on slate.
4. Math: show the frequency ratio; card on Lissajous figures and periods.
5. New colours: gold, cyan, rose, rainbow trace.

### Ice breach (`icebreach`)

Exists today: Surface, Dive, Ice.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Film filters from Star Chart.
2. Environments: polar day, polar night with aurora, blizzard.
3. Sub rise: dark shape under the ice, a groan, then the breach.
4. Fractures: radial cracks; slabs tip and slide.
5. More to do: drill a hole, walk on the ice; seal easter egg.

### Jellyfish tank (`jellyfish`)

Exists today: one tank; Flow, Tap.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Tanks: round with big moon jellies, tall column with sea nettles, wide with comb jellies, dark with deep-sea jellies.
2. One kind and colour per tank; rare disco tank.
3. Fix the glow flicker.
4. Much slower default rotation.
5. PBR glass, faint reflection, slow zoom right up close.

### Kintsugi (`kintsugi`)

Exists today: one bowl; glazes Celadon, Shino, Tenmoku, Indigo; vein width.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Random cracks; the object starts whole.
2. Better crumb physics; dust and fragments fade as it heals.
3. Free camera orbit.
4. Objects: tea bowl, vase, plate, sake cup, teapot.
5. Stage: low wooden table, soft daylight, slow and serene.

### Lathe (`lathe`)

Exists today: 18 woods, 5 tools, Close, Iso and Wide cameras.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Own session.
2. Bar buttons become interactive parts on the lathe.
3. Camera modes in a dropdown (bar v3 standard).
4. On removal or reset: orbit the finished piece on a bokeh background.
5. Longer, wider bench against the wall; stronger light shafts and dust.

### Leaf shadows (`leafshadows`)

Exists today: 15 shadow objects (Bird, Cat, Rabbit, Butterfly, Flower, Coffee cup, Wine glass, Key, Scissors, Open hand, Fist, Pointing finger, Peace sign, Bent arm, Leg and foot); Breeze.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Remodel branches and leaves; kinds: oak, maple, birch, palm frond, fern, blossom twig.
2. Scenes: bedroom wall morning, café table noon, studio dusk, street lamp at night (East Van pole, sways in wind).
3. Shared time of day.
4. Sound: soft wind in leaves, tapers low unless touched; slow TV, 10-minute timeout.
5. Hold: wind follows the cursor, most visible in the blurry gobo area.

Bean: stimming-yvw0. Done: 10-minute timeout, sound taper, hold steers the wind.

### Lichtenberg burn (`lichtenberg`)

Exists today: Acrylic, Board, Panel; Voltage, Branching, Ember life, Glow.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. 10 materials: acrylic, wood, glass, leather, ceramic tile, cork, slate, bone, felt, playing card.
2. Fidelity: glowing burn front, smoke wisps, charred edges.
3. Controls: voltage and duration only.
4. Stays in the Lab until good enough.
5. New electricity toys, own beans, Lab: Jacob's ladder, Tesla coil, electrolysis tray.

### Magnet balls (`magnet`)

Exists today: Ring, Hexagon; Field lines.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. 10 north and south colour pairs, random on load.
2. Sizes small to large; bigger pulls stronger.
3. PBR: nickel, gold, black chrome.
4. Shapes: sphere, cube, cylinder, plus the existing ring.
5. Field lines stay.

Bean: stimming-1xht. Done: all five; Finish in the bar, Shape and Size in Settings.

### Marbling (`marble`)

Exists today: a photo mode.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Tools: comb, stylus, rake, drop pipette.
2. Reset with a new pattern or drip one in.
3. Patterns: Turkish ebru, Italian, stone, peacock.
4. Photo mode becomes a shared camera later (parked).
5. Lift a print onto paper at the end.

### Mesh ball (`meshball`)

Exists today: Mango, Grape, Lime, Rainbow, Glitter, Goo; Wobble.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Fix ball clipping through the ropes.
2. Break the ball; liquid flows out with the fire-fluid shader.
3. 10 effects: honey, lava, slime, glitter bomb, confetti, ink, jelly, mercury, sparks, bee swarm.
4. Materials: rubber, glass, foam, metal.
5. Small shading and model upgrade.

### Lit motorway (`motorway`)

Exists today: Sodium, LED, Tactical, Thermal; Atlas; Fog, Haze, Tilt-shift.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Purpose: a night drive across real road maps, educational and pretty.
2. Roads from OpenStreetMap, baked for 6 places.
3. Map styles in a dropdown.
4. Atlas becomes a cleaner map card.
5. Easter egg: fake invasion briefing over Belgium in Tactical style.

### Music box (`musicbox`)

Exists today: a Tune control.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Full redesign: open wooden box, brass comb, pinned cylinder, close view.
2. Make music: tap pins onto a paper strip that feeds through.
3. Tunes: 6 public-domain melodies plus your own.
4. Sound: real comb plucks with wooden box resonance.
5. Wind-up key sets the speed.

### Night vision (`nvg`)

Exists today: scenes Harbour, Room, Field, Raid; looks Green, White, Phosphor; Mono, Dual, Quad tubes.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Shader goes to the FX lab as a shared filter.
2. Game: find hidden things in each scene.
3. Military easter eggs: 3 scenes (Raid plus 2 new).
4. Fun scenes: fox in the garden, sleepover, ghost hunt, haunted attic, cat stealing food.
5. Keep existing looks and tubes.

### Observatory (`observatory`)

Exists today: Site, Look, Shot, City light.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Joins Out There; follows Star Chart conventions.
2. Clean-up first: intro animation, distant fog, landscape, day-to-night start.
3. Faint beam from the dome lights a soft circle on the sky.
4. Own session; spec the functions first.
5. Probe-camera effects for the big telescope's abilities.

### Oil slick (`oilslick`)

Exists today: Film, Lamp, Grey, Sky, Dusk.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Close out: one fidelity pass, then done.
2. Shader goes to the shared fluid FX.
3. Becomes a burnable in Fire.
4. Interaction: drag to swirl, tap to drop.
5. Nothing else new.

### Opal turn (`opal`)

Exists today: Lamp.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Small shader pass.
2. Stones: black opal, boulder, fire opal, crystal, Ethiopian.
3. Opal shader becomes a shared FX card.
4. Cuts: cabochon, oval, freeform.
5. Done after this.

### Plasma globe (`plasma`)

Exists today: palettes Violet, Ice, Ember.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Matte black base; more realistic glass and filaments.
2. Room view: the globe's glow fills a dark room.
3. Real kinds: classic, dome, tube, disc.
4. 5 forbidden: lightning in a jar, galaxy, tiny storm, ghost, sun.
5. Object tray like Lava lamp; easter egg: two-finger touch arcs between them.

### Pop field (`pop`), signed off

Answers (Tom, 2026-12-13):
1. Hold and drag over a big bubble pops it; no re-click.
2. Nothing else.

Bean: stimming-bknp. Done: a held drag bursts big bubbles.

### Pottery wheel (`pottery`)

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Own session, based on real steps: centre, open, pull, shape, trim.
2. Subtler shaping: finger pressure, wet hands.
3. Clays: stoneware, porcelain, terracotta. Glazes: celadon, tenmoku, shino, ash, crackle.
4. Kiln firing; orbit the finished piece in 3D.
5. PBR on wheel, table, slip.

### Hydraulic press (`press`)

Exists today: 14 objects (Alarm clock, Brick, CRT television, Clay block, Copper slug, Drink can, Glass tumbler, Keyboard, Rubber ball, Smartphone, Sponge cake, Toaster, Transistor radio, Wood block).

Answers (Tom accepted Claude's picks, 2026-12-13):
1. 10 new: rubber duck, crayon box, bowling ball, pineapple, gummy bear, padlock, light bulb, toy brick stack, ceramic mug, wax candle.
2. All objects: model and PBR updates, own crumple zones.
3. Camera: long-lens view plus current view; shake and blur on impact.
4. Smoke via shared fluid smoke FX; CRT plays a TV tree programme.
5. Scene: press PBR, fixed dial, baked GI.

### Heat putty (`putty`)

Exists today: Violet, Teal, Noir.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Hand model and shading upgrade.
2. Types: classic thermal, glitter, magnetic, glow, clear with flakes.
3. 12 thermal colour pairs.
4. Temperature: hairdryer and ice pack in a tray.
5. Extras: stretch and snap, poke holes, fold over.

### Rain on glass (`rain`)

Exists today: Drizzle, Rain, Storm, Wind.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Slow TV screensaver, 10-minute timeout.
2. Its shader becomes the shared wet-glass base.
3. Views: city at night, forest, train window, café.
4. Sound: rain on glass, distant thunder, muted by default.
5. Shared time of day.

### Rupert's drop (`rupert`)

Exists today: Stress, Polarised, Dispersion; replay speed.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Remove hammer and pincher from the icon.
2. Slight random drop shape; no ribbing.
3. Hot landing scorches and steams the surface.
4. Cracks propagate with particle sparks; dust drifts away, then a new drop.
5. Cameras: high-speed side, top-down, macro.

### AnnaOS (`shadyos`), renamed Ghost OS

Exists today: Boot, Boot screen, Safe mode, Blue crash, Screensaver, Haunt, Shut down, Grey curtain, Balloon, Jelly, Clock, Smear, Trail.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Cut list indefinitely (with the slate bean for toys.json).
2. First: a written inventory of every interaction in its toy doc.
3. Rename to Ghost OS.
4. Performance fix only if cheap.
5. No design pass for now.

### Snow globe (`snow`)

Exists today: one scene; Shake.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. 15 globes: winter village, forest cabin, lighthouse, city skyline, deer, snowman, penguin colony, ski chalet, castle, train, church, desert with sand, ocean with bubbles, space with stars, volcano with ash.
2. Particles per globe: snow, glitter, sand, bubbles, stars, ash.
3. More particles, sharper image, round glow orbs via shared glow.
4. Small PBR update on base and inner scene.
5. A globe tray.

### Parcel sorter (`sorter`)

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Own session.
2. Semi-realistic PBR; tone down cartoon colours.
3. Real conveyor network: intake, scanner, sorter arms, chutes.
4. The bus becomes a closed, animated delivery van.
5. Packages carry real-looking routing codes.

### Spark wheel (`spark`)

Exists today: Steel, Titanium, Ferro, Sparkler, Comet, Confetti, Popcorn, Ice; Wet and Dry floor; Smoke, Trails.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Sparks become a shared shader module.
2. Scene: workshop desk, soft lamp.
3. Burnables: paper sheet, fuse, candle wick, steel wool pile.
4. Keep the motion-following smoke.
5. Keep it simple.

### Steel wool (`steelwool`)

Exists today: Fine, Medium, Coarse; Sparks, Branching, Afterglow.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Kinds: pad, ball, spun whisk, coil.
2. Interaction: 9V battery to light, blow to spread, spin on a string.
3. Effects: falling sparks, orb trail when spinning, slag drops.
4. Battery and sparks share code with the electricity toys.
5. Stays simple.

### Stir vortex (`stirbar`)

Exists today: dyes Blue, Green, Violet; Speed.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Promote to main (Tom's call, recorded).
2. Vortex shader on Tornado alley principles.
3. Add-ins: milk, oil, sand, glitter, food colouring, ink.
4. PBR on beaker and stir plate, close zoom, real mixing.
5. Forbidden: liquid mercury, galaxy, lava, tiny whirlpool fish.

### Subway (`subway`)

Answers (Tom, 2026-12-13): stays on the cut list; no work.

### Tablecloth yank (`tablecloth`)

Exists today: Yank, Speed; rag catches fire.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Cloth follows the cursor with more weight, less jitter.
2. Camera: low table-height view plus current view.
3. PBR on all; wine spills stain the cloth red and wet.
4. Arrangements: fruit bowl, Burgundian feast, tea set, birthday cake, seafood platter; all splatter on the floor.
5. Rag fire stays.

### Leaky condo (`tarpwrap`)

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Tarp effect becomes a shared FX card.
2. Diorama gets its own session later.
3. Nothing else until then.

### Tesseract (`tesseract`)

Exists today: Hypercube, 16-cell, 24-cell; Slice, Invert.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Small toon shader pass; clearer colour blending.
2. Unusual angle: the tesseract slices through your 3D room, cross-sections on the furniture.
3. A plain-words card on what you see.
4. Controls: a labelled dial per 4D rotation plane.
5. Add 120-cell and 600-cell.

### Traffic wave (`traffic`)

Exists today: Cars; the ring road.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Real grid: a baked segment of a real city beside the ring.
2. Edu card on phantom jams and backward-spreading braking.
3. Interaction: tap a car to brake, add a lane, set a speed limit.
4. Easter eggs: duck family crossing, a car with a mattress on its roof.
5. Light car colours; headlights at night.

### Star trails (`trails`), signed off

Exists today: Meteors, Shower, North, South, Equator, Monochrome, True colour.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Fidelity: accurate stars, no cloud seams, realistic aurora and haze.
2. Random horizon: desert butte, pine ridge, lake, lighthouse.
3. Shooting stars redone.
4. Bar: remove Shutter (duplicates click); add the tooltip nudge.
5. Easter eggs: a satellite flare, one ISS crossing.

### Turing skin (`turing`), renamed Animal coats

Exists today: Coat, Reef, Stripes, Chalk, Ember, Amber, Byte.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Edu: how animals get spots and stripes; card on Turing's reaction-diffusion.
2. Retexture as real coats: leopard, zebra, giraffe, pufferfish.
3. No dense small holes by default.
4. Keep Reef and Stripes.
5. Rename to Animal coats.

Bean: stimming-dqcu. Done: all five; Giraffe needs Tom's look.

### Wave machine (`wavemachine`)

Exists today: Weights, Flick, Still.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Sound: soft and wooden, muted by default.
2. Model upgrade with PBR.
3. Merges into a Waves theme: wave machine, ripple tank, slinky in one toy.
4. Edu card on wave speed, standing waves, resonance.
5. Knock a weight to start a wave you can chase.

### Albedo (`albedo`)

Exists today: Edge City, Top down, Time of day, Weather, Fog.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Flagship; own master session.
2. Stays the test bed for shared sky, atmosphere, weather shaders.
3. City builder shared with Leaky condo as one kit.

### Aquarium (`aquarium`), Lab

Answers (Tom, 2026-12-13): stays in the Lab; later an ambient night-time waiting-room tank. No work now.

### Balloon letters (`balloons`)

Exists today: Foil, Gold, Silver, Rose, Holographic; Release.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Deflated balloons sink slowly off screen; real deflation sound.
2. Shared tooltip and nudge system, shown on the intro: "type to spell"; reuse the help keyboard icon.
3. New materials: matte latex, chrome, glitter, glow; fantastical: cloud, water, lava.
4. Own pop and squeak per material.
5. Colour controls in a tray.

### Singing bowl (`bowl`)

Exists today: Small, Medium, Large; Ripples, Room.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Remove the bubbling water noise.
2. Deep sound sim: partials from bowl size, beating between modes.
3. Easier start: a slower rim rub takes.
4. PBR on water, bowl, table; inner glow responds to the water.
5. Shared time of day; window gobo sunlight on the bowl.

### Deep Field (`deepfield`)

Answers (Tom, 2026-12-13): own sessions; no questions here.

### Tornado alley (`tornado`)

Answers (Tom, 2026-12-13): performance spike first; no other work until it is under control; flagship after.

### Whiteout (`whiteout`)

Exists today: Lamp, Wind, Gust.

Answers (Tom accepted Claude's picks, 2026-12-13):
1. Small sound pass: wind, creaks, distant howl.
2. Cabin pass; interior light toggles by click and fills the room volumetrically.
3. Layered treeline behind, fading into the snow.
4. Interaction: wipe frost off the window; fox crossing easter egg.
5. Slow TV; check in FX lab whether its fog matches Window seat's.

Whiteout: Bean: stimming-mnr3. Done: room light (tap the window), treeline, Slow TV, beta.

### Still open with Tom

- TV tree second ominous tree (TV1): Claude's pick, Tom asked for it 2026-12-13: a bare birch in a snowy Eastern Bloc forest at night, old CRTs hung in its branches, test cards and anthem tones, a lone sodium lamp. Pairs with the cornfield American gothic tree.
- Review of Claude's 15 cauldron ingredients (see the duplicates table).

Lava: Bean: stimming-uit8. Done: slow TV (10 min), finishes, four hidden fillings, 20% taller, bedroom far view (V).
