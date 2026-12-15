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

No speed number exists yet. The budgets are targets: 60 fps at the wide view and 30 fps at the tight view on Tom's machine, high tier.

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

## Wave 4: light

| # | Task | Who |
|---|---|---|
| 4.1 | Two light sources in a room: the main one and a small one, each with its own warmth | L |
| 4.2 | Dimmer levels: bright, evening, one lamp only | S |
| 4.3 | Contact shadow under each piece, and a soft shadow of the figure on the wall | L |
| 4.4 | Lit things tint their room: TV, aquarium, grow light, neon | S |
| 4.5 | Balcony undersides: check the blend at every corner and bay | S |
| 4.6 | Lights change as homes do: the hall first, then the room; bedrooms go dark last | S |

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
| 8.2 | Size under 5 MB. The folders are 3.2 MB on disk today; the five sounds are 2.4 MB of it | S |
| 8.3 | Reduced motion, lost GPU context, tab hidden for an hour | S |
| 8.4 | Credits, help copy, the annex, `docs/toys/sonder.md` | S |
| 8.5 | New still, favicon and share card; Tom runs the commands | Tom |
| 8.6 | Version 1.0 and sign-off | Tom |

Day mode stays out of this release. It waits in `stimming-e9st`.

## Order

0, 1, 2, then 3 and 4 in turn, since both edit `rooms.js`. Wave 6 edits `field.js` and can run beside 2 to 5.
Wave 5 fills the gaps. Waves 7 and 8 close it.

## Tom decides

1. The wall colours (2.1) and the skyline landmarks (6.4).
2. Whether day mode really stays out.
