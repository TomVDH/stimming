# Sonder: the release plan

Status: draft, waits for Tom's go · Beans: `stimming-msj1` (the toy), `stimming-e9st` (slow TV)

Tom, 2026-12-14: close Sonder out as the final S tier diorama for Vistas.
He asks for speed (culling, LoD), a better mid and far city, light tweaks, better furniture and plants,
cheap PBR walls in more colours, and many more lived-in details. Sonnet does most of the work.

## Rules for every task

1. One task, one commit, one Sonnet session at a time on `rooms.js`. Two writers never share a file.
2. Bump the shader cache key (`rooms-near-N`, `rooms-slab-N`) on each shader change.
3. Keep Tom's Dev values and the tap, hold and drag controls as they are.
4. Every new look value gets a Dev row. Every new detail takes its place from the room's seed.
5. Run `node --test tests/sonder*.mjs tests/rooms*.mjs`. Check once in the pane, then hand to Tom.
6. A task that costs more than its budget below does not land.

**Who:** S = Sonnet alone from this page. L = the lead model writes the shader or picks the look; Sonnet wires it in.

## Wave 0: measure first

| # | Task | Who | Done when |
|---|---|---|---|
| 0.1 | A bench page state: `?bench` runs five fixed views (tight room, 560 mm, 250 mm, 71 mm wide, street) and prints the median and worst frame time, draw calls and triangles | S | Two runs agree within 10% |
| 0.2 | Record load time and shader compile time on each tier | S | Table in this file |

Targets on High: 60 fps wide (16.7 ms) and 30 fps tight (33.3 ms).

### WebGPU release check (`stimming-9dyb`, 2026-12-27)

Main page, `?bench&qa&tower=0`, in-app pane, DPR 2. Each view gives two medians in ms, 90 GPU-completed draws each. First is time from navigation to the first draw. Compile is the additional time through `furnished()`, including the mirror and figures. These are repeat visits. The bench holds resolution fixed and skips video and audio loads.

| Tier | Viewport / buffer | First ms | Compile ms | Tight ms | 250 mm ms | Wide ms | Views within 10% |
|---|---|---:|---:|---|---|---|---:|
| High | 999×836 / 1966×1640 | 3575 | 1839 | 95.6 / 124.0 | 133.1 / 147.1 | 113.7 / 94.9 | 2/5 |
| Medium | 999×836 / 1340×1118 | 3362 | 1769 | 39.1 / 67.2 | 99.7 / 84.8 | 75.1 / 58.6 | 2/5 |
| Low | 812×375 / 1592×718 | 3598 | 1834 | 60.8 / 51.3 | 54.1 / 37.5 | 43.9 / 26.2 | 0/5 |

High and Low ran in sized frames. High used a frame-local quality setting. Low used Standard with a short viewport on desktop. A type check overlapped part of the run. High missed both targets on both passes. Repeat on an idle machine before comparing changes. Sustained play and a physical phone remain open.

The 3D comparison (`stimming-cctd`) uses one tower. The main page still runs the original room shader. The two scenes have different costs.

## Wave 1: speed

| # | Task | Where | Who |
|---|---|---|---|
| 1.1 | Room LoD by pixel size (`rmPx`). Under 1 cm a pixel: all. 1 to 4 cm: no small things, clock, switch or trims. Over 4 cm: furniture as one tone. Over 12 cm: the far window. Fade over a band, so nothing pops | `rooms.js` | L |
| 1.2 | Early out: drawn blinds and shut curtains skip the room; dark rooms skip the fixtures and figures | `rooms.js` | S |
| 1.3 | Cull the far field by sector. 210 spots become 630 instances and all draw today. Sort by angle and draw only the sectors in view | `field.js` | S |
| 1.4 | Show only the Megacity copies in view; there are three | `field.js` | S |
| 1.5 | Hide near-tower decor, rails, bulbs and folk on faces that look away, and small decor under 2 px | `field.js`, `vancouver.js` | S |
| 1.6 | Compile shaders behind the intro with `compileAsync`; no freeze at the first frame | `main.js` | S |
| 1.7 | Read the rare rooms once per tower, not at each slow TV start | `shots.js` | S |
| 1.8 | Refresh the mirrored city only when the sky or the towers change | `main.js` | S |
| 1.9 | Resolution steps down under load before any detail goes; film keeps its even beat | `main.js` | S |

### Graceful loading

| # | Task | Who |
|---|---|---|
| 1.10 | Load in rings: the hero first, then neighbours, mid field, far city, decor. Each ring fades in; none blocks a frame for over 8 ms | L then S |
| 1.11 | The opening shot starts tight on one window, so only the hero must be ready. Load the rest during its first ten seconds, before the pull back | L |
| 1.12 | TV loops and sounds load only when first needed | S |

## Wave 1b: the building itself

Tom, 2026-12-14: real gaps where no suite is, for columns and lifts. Vancouver is the model. Open reference photos first.

| # | Task | Who |
|---|---|---|
| 1b.1 | Wide faces close one or two bays with solid wall. Undone 2026-12-17: the shell follows the rooms, and every bay has a room | undone |
| 1b.2 | The core: one face with a blank lift shaft and a thin stair window strip with dim light. Corner tower done 2026-12-17; left: the other four, vents | M |
| 1b.3 | Columns: round or square concrete columns that run past the slabs at corners and balcony ends | S |
| 1b.4 | Corner tower: its own plan. Two-bay corner suites in full glass, a solid spine beside them, bedrooms in punched windows. Done 2026-12-17 from the floor plans, without the spine | done |
| 1b.5 | Balconies that stack in strips and change with each band of floors. Done 2026-12-17; no floors without any | done |
| 1b.6 | Plant floors, louvres, and a podium that steps back | S |

## Wave 2: walls

| # | Task | Who |
|---|---|---|
| 2.1 | Wall colours: 5 today, 24 next. Chalk whites, clay, sage, ink blue, ochre, plum, dusty pink, forest. Weighted: 60% quiet, 30% coloured, 10% deep | S, Tom picks the list |
| 2.2 | One feature wall in four rooms: another colour, wood slats, brick, tile, wallpaper in four patterns, or half-height panelling | S |
| 2.3 | Cheap PBR: one small tiling texture holds height, roughness and wear for plaster, wood, brick and fabric. One sample per wall, a bump from its slope, one highlight from the room's lamp. Off over 2 cm a pixel | L |
| 2.4 | Floors: oak, dark oak, herringbone, concrete, carpet, tile. Gloss by type, with a soft mirror of the lamp | L then S |
| 2.5 | Ceilings: cornice, beams, exposed concrete, a ceiling rose | S |

## Wave 3: furniture and plants

| # | Task | Who |
|---|---|---|
| 3.1 | Rounded edges and cushions on sofas, beds and chairs; legs off the floor; throws and pillows | L sets one, S does the rest |
| 3.2 | Two or three shapes for each main piece: sofa, bed, table, chairs, kitchen, desk | S |
| 3.3 | Indoor plants with real outlines: monstera, rubber plant, snake plant, fern, hanging pothos, olive tree | L sets two, S the rest |
| 3.4 | Balcony plants and the sky garden: replace round balls with branches and leaf clumps; three tree kinds | L then S |
| 3.5 | Lamps: arc lamp, paper globe, tripod, pleated shade, pendant row | S |

Tom, 2026-12-14: better texture and look on most objects, above all chairs, sofas, TVs and lamps; more variety in placement.

| # | Task | Who |
|---|---|---|
| 3.6 | Surface by type: woven cloth, velvet, leather, oiled wood, brass, glass. A grain, an edge highlight and a soft sheen each | L sets six, S applies |
| 3.7 | TVs: a thin frame, a stand or wall mount, a soundbar, a standby light, a reflection when off | S |
| 3.8 | Sofas: seat and back cushions with seams, piping, arm shapes; a chaise, a two-seater, a sagging old one | S |
| 3.9 | Chairs: spindle, bent ply, shell, upholstered, stool; a set can have one odd chair | S |
| 3.10 | Placement: ten room layouts, not four. Sofas face the view, the TV or each other; rugs sit off centre; pieces turn by a few degrees | L then S |
| 3.11 | Clutter by household: a family, a student, a couple, an older person, someone who has just moved in. It sets the amount and kind of things | L then S |

## Wave 4: light

| # | Task | Who |
|---|---|---|
| 4.1 | Two light sources in a room: the main one and a small one, each with its own warmth | L |
| 4.2 | Dimmer levels: bright, evening, one lamp only | S |
| 4.3 | Contact shadow under each piece, and a soft shadow of the figure on the wall | L |
| 4.4 | Lit things tint their room: TV, aquarium, grow light, neon | S |
| 4.5 | Balcony undersides: check the blend at every corner and bay | S |
| 4.6 | Lights change as homes do: the hall first, then the room; bedrooms go dark last | S |

## Wave 4b: shared effects and the haze

Tom, 2026-12-14: a raymarched distance haze, and one clean way to use the shared effects. Prism is the pattern.

**The pattern** (`prism/src/main.ts`): values are the module's defaults, then `fxPreset(toy, card)`, then `fxStored(toy, card, keys)`.
Dev rows come from `moduleRows(card, values, onChange)`. The toy holds no slider, default or copy of its own for a shared effect.

| # | Task | Who |
|---|---|---|
| 4b.1 | Distance haze from `shared/fogvolume.js` (`FOG_VOLUME`, `fvSigma`, `fvMarch`): thick near the ground, thin by the crowns, lit by the street and the windows. March at a quarter of the pixels with the depth buffer, then upsample on depth edges. Start at 0.45 MP and 24 steps: a 1 MP march once lost the GPU in the pane | L |
| 4b.2 | The march replaces `hazeD` and `hazeH` on the towers, far field and city, so all three fade by one rule. The low tier keeps the simple haze | L |
| 4b.3 | A `fogvolume` row set in `shared/devrows.js` and an FX lab card if it has none | S |
| 4b.4 | Output (ACES): use the `output` card's rows, not Sonder's own "Tone curve" row | S |
| 4b.5 | Sky, film, precip and slow TV: the same three-step values, one Dev group for each card, the card's own names | S |
| 4b.6 | Bokeh, glow and grade: compare Sonder's lens blur and bloom with the shared cards. Move to the card if the picture holds; if not, extend the card | L, then S |
| 4b.7 | Window glass and room light: one row set for the `megacity/near` module, so any toy with these towers gets the same controls | S |
| 4b.8 | One start-up test: every shared module in Sonder has its Dev group and its preset entry | S |

Tom's stored Dev values must survive the move: map old keys to new ones once.
Changes in `shared/` need their own bean. Tom asked for this round; the haze look waits for his eye.

## Wave 5: lived-in details

Each is small, well lit, and stands where a person would leave it. Sonnet builds them in groups of five.

**Windows and sills**
- [ ] Herb pots, one half dead · a row of sea glass · a propped postcard
- [ ] A cat asleep in the window; its tail moves
- [ ] Paper snowflakes and a child's drawing stuck on the pane
- [ ] A half-done jigsaw · a chess game left mid-play

**Kitchen**
- [ ] A kettle with steam · a pan rack · magnets and a list on the fridge
- [ ] Dishes in the rack · a fruit bowl · an open wine bottle
- [ ] The oven light on, with something in it · the fridge door opens for a moment

**Living room**
- [ ] A coat over a chair · shoes by the door · an umbrella stand
- [ ] A laptop left open · a record on the turntable, turning
- [ ] A guitar on its stand · a blanket fort with a torch inside
- [ ] Moving boxes and a bare bulb · a half-built flat-pack shelf
- [ ] A long table after dinner, its candles low

**Bedroom and bath**
- [ ] A bedside lamp with a book face down · a phone lighting a face
- [ ] A cot with a turning mobile and a night light
- [ ] Laundry on a rack · an ironing board · an unmade bed
- [ ] A frosted bathroom window, lit, with a shape behind it

**Balcony**
- [ ] A bike under a cover · a barbecue with a faint glow · a watering can
- [ ] Wet washing in the rain · a glass and an ashtray on the rail table
- [ ] A telescope on the moon · a heat lamp with two chairs

**Lights that stay on**
- [x] Grow-light plant shelf, aquarium, lava lamp, moon lamp
- [ ] A terrarium · a neon sign · a games room with a colour strip
- [ ] A 3D printer at work · a sewing lamp · a reptile tank with a red lamp

**People**
- [ ] Slow breathing and weight shifts for everyone
- [ ] Turning a page, sipping, looking up at the TV
- [ ] Walking to the window, looking out, walking back
- [ ] Two people slow-dancing · a parent rocking a child

## Wave 6: the mid and far city

| # | Task | Who |
|---|---|---|
| 6.1 | Mid towers: balconies, a lit stair core, crown lights, some string lights, a sky garden band | L then S |
| 6.2 | Room light in mid windows matches the near towers in colour and level; no jump where one set ends | L |
| 6.3 | Far city: more varied heights, darker gaps, clusters, and window points that thin out with the haze | S |
| 6.4 | A skyline with a few landmarks of our own, and mountains behind with a handful of lights | L, Tom picks |
| 6.5 | Street glow between the towers; lamp posts, light cones and cars (first version in `c9cf6519d`) | S |
| 6.6 | Shared clouds, lit from below by the city | S |

## Wave 7: slow TV and mid-building floors

| # | Task | Who |
|---|---|---|
| 7.1 | Tune the opening shot and the pace with Tom | L |
| 7.2 | Keep the camera level for rooms near the roof | S |
| 7.3 | Gym or lap pool, plant floor with steam, a flat under renovation, a window-cleaning cradle | S |
| 7.4 | Rotate the TV loops: eight of all our toys on each visit, plus one of Sonder | S |

## Wave 8: release

| # | Task | Who |
|---|---|---|
| 8.1 | Run the bench on high, medium and low, and on a phone | S, Tom on the phone |
| 8.2 | Size under 15 MB (Tom, 2026-12-17). The folders are 3.2 MB on disk today; the five sounds are 2.4 MB of it | S |
| 8.3 | Reduced motion, lost GPU context, tab hidden for an hour | S |
| 8.4 | Credits, help copy, the annex, `docs/toys/sonder.md` | S |
| 8.5 | New still, favicon and share card; Tom runs the commands | Tom |
| 8.6 | Version 1.0 and sign-off | Tom |

Day mode stays out of this release. It waits in `stimming-e9st`.

## Order

0, 1, 1b, 2, then 3 and 4 in turn, since both edit `rooms.js`. Wave 6 edits `field.js` and can run beside 2 to 5.
Wave 5 fills the gaps. Waves 7 and 8 close it.

## Tom decides

1. The wall colours (2.1) and the skyline landmarks (6.4).
2. Whether day mode really stays out.
