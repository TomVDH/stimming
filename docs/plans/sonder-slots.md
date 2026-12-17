# Sonder: floor plans and procedural slots

Status: draft, for Tom · Bean: `stimming-qpup` · Feeds: `stimming-3nk2`, `stimming-rtvx`, `stimming-jl5z`, `stimming-1d7i`, `stimming-6jzj`

Every count comes from `node tools/sonder-slots.mjs` (seeds 1 to 200 per tower kind, balconies seeds 1 to 20, each kind's own floor count). The sheets come from the same tool with `--svg` (seed 3). Nothing in the toy changed.

How to read the counts:

- A **plan** is one floor layout. A tower has four typical layouts and one penthouse per stack.
- Fault counts are per plan, not per floor.
- Collision shares are computed from the box data and the layout rules, not from a render. Lit TV rooms are taken as 15% of living rooms.
- "Home" is one suite. "Room" is one room record of the plan.

Sheets: [point](sonder-slots-point.svg), [slim](sonder-slots-slim.svg), [corner](sonder-slots-corner.svg), [pair](sonder-slots-pair.svg), [stepped](sonder-slots-stepped.svg).

## 1. Floor plans

### Plans and homes

| Tower | Plans | Floors | Homes per plan | Homes with a layout fault | Floors with any two rooms overlapping | Largest | Floors with two homes overlapping | Largest | Floors that overlap before the snap |
|---|---|---|---|---|---|---|---|---|---|
| Point | 999 | 6400 | 5.2 | 53% | 100% | 2.0 m² | 0% | 0.0 m² | 0% |
| Slim | 999 | 7600 | 5.4 | 33% | 100% | 3.8 m² | 59% | 0.4 m² | 0% |
| Corner | 999 | 5600 | 5.4 | 51% | 92% | 3.6 m² | 0% | 0.0 m² | 0% |
| Pair | 1997 | 10200 | 5.0 | 28% | 100% | 3.6 m² | 55% | 0.3 m² | 0% |
| Stepped | 1655 | 6800 | 5.3 | 40% | 100% | 2.5 m² | 17% | 2.5 m² | 0% |

### Suite types

| Tower | Type | Count | Share | Area m² (least, median, most) | Room sets (share) |
|---|---|---|---|---|---|
| Point | 2bed | 3196 | 62% | 84.9, 98.0, 115.8 | BA BA BED BED ENT KIT LIV W/D (100%) |
| Point | 1bed | 1598 | 31% | 47.1, 56.5, 58.5 | BA BED ENT KIT LIV W/D (100%) |
| Point | penthouse | 400 | 7.7% | 265.5, 265.5, 265.5 | BA BA BA BA BED BED BED BED DEN DIN ENT KIT LIV W/D (100%) |
| Slim | 2bed | 1968 | 37% | 67.5, 78.3, 95.9 | BA BA BED BED ENT KIT LIV W/D (100%) |
| Slim | 1bed | 1480 | 28% | 50.4, 61.3, 72.2 | BA BED ENT KIT LIV W/D (100%) |
| Slim | studio | 1316 | 25% | 28.8, 35.3, 45.6 | BA ENT KIT LIV (91%); BA ENT KIT LIV W/D (8.7%) |
| Slim | penthouse | 400 | 7.5% | 202.6, 211.6, 211.6 | BA BA BA BA BED BED BED DEN DIN ENT KIT LIV W/D (100%) |
| Slim | 1bed+den | 199 | 3.7% | 68.8, 77.8, 77.8 | BA BED DEN ENT KIT LIV W/D (100%) |
| Corner | 2bed | 3196 | 59% | 82.2, 96.1, 114.3 | BA BA BED BED ENT KIT LIV W/D (100%) |
| Corner | 1bed | 1318 | 24% | 49.4, 49.4, 71.3 | BA BED ENT KIT LIV W/D (100%) |
| Corner | penthouse | 400 | 7.4% | 262.8, 262.8, 262.8 | BA BA BA BA BED BED BED DEN DIN ENT KIT LIV W/D (100%) |
| Corner | studio | 328 | 6.1% | 35.6, 35.6, 35.6 | BA ENT KIT LIV (100%) |
| Corner | 1bed+den | 153 | 2.8% | 71.3, 71.3, 71.3 | BA BED DEN ENT KIT LIV W/D (100%) |
| Pair | 2bed | 3934 | 40% | 68.9, 82.2, 99.5 | BA BA BED BED ENT KIT LIV W/D (100%) |
| Pair | 1bed | 2488 | 25% | 49.5, 61.4, 72.2 | BA BED ENT KIT LIV W/D (100%) |
| Pair | studio | 2075 | 21% | 32.1, 38.3, 42.2 | BA ENT KIT LIV (53%); BA ENT KIT LIV W/D (47%) |
| Pair | penthouse | 800 | 8.1% | 194.4, 212.4, 212.4 | BA BA BA BA BED BED BED DEN DIN ENT KIT LIV W/D (100%) |
| Pair | 1bed+den | 603 | 6.1% | 69.0, 76.0, 76.0 | BA BED DEN ENT KIT LIV W/D (100%) |
| Stepped | 2bed | 4802 | 54% | 59.0, 93.3, 120.5 | BA BA BED BED ENT KIT LIV W/D (100%) |
| Stepped | 1bed | 2226 | 25% | 47.1, 54.0, 71.0 | BA BED ENT KIT LIV W/D (100%) |
| Stepped | studio | 1226 | 14% | 27.7, 34.3, 42.1 | BA ENT KIT LIV (59%); BA ENT KIT LIV W/D (41%) |
| Stepped | penthouse | 400 | 4.5% | 165.3, 165.3, 165.3 | BA BA BA BA BED BED BED DEN DIN ENT KIT LIV W/D (100%) |
| Stepped | 1bed+den | 162 | 1.8% | 71.0, 71.0, 71.0 | BA BED DEN ENT KIT LIV W/D (100%) |

### Rooms (all towers)

| Room | Count | Short side m | Long side m | Area m² (least, median, most) | Has a window | Wraps a notch | Lit windows share |
|---|---|---|---|---|---|---|---|
| LIV | 34668 | 3.0 to 6.3 | 3.2 to 9.9 | 9.9, 21.7, 42.4 | 100% | 23% | 51% |
| BED | 52019 | 3.0 to 6.3 | 3.3 to 6.8 | 10.5, 15.9, 42.4 | 100% | 1.2% | 40% |
| KIT | 34668 | 0.0 to 3.3 | 2.2 to 11.7 | 0.0, 10.1, 36.8 | 33% | 0% | 5.9% |
| W/D | 31322 | 0.8 to 1.4 | 2.1 to 2.4 | 1.7, 1.9, 3.4 | 0% | 0% | 0% |
| BA | 58964 | 0.0 to 3.0 | 2.1 to 3.3 | 0.0, 4.1, 9.9 | 2.7% | 0% | 0.8% |
| ENT | 34668 | 1.2 to 2.4 | 2.1 to 4.0 | 2.7, 5.0, 9.6 | 0% | 0% | 0% |
| DIN | 2400 | 3.0 to 6.0 | 4.3 to 6.8 | 14.1, 33.7, 37.4 | 100% | 0% | 2.0% |
| DEN | 3517 | 2.0 to 3.0 | 2.4 to 8.7 | 4.9, 12.9, 23.1 | 0% | 0% | 0% |

### Faults (counts over all plans)

| Fault | Point | Slim | Corner | Pair | Stepped | All |
|---|---|---|---|---|---|---|
| BA behind glass | 200 | 200 | 400 | 400 | 400 | 1600 |
| BA reached only through a bedroom or bathroom | 2344 | 1767 | 2344 | 3525 | 3121 | 13101 |
| BA snapped to nothing (under 0.3 m wide) | 0 | 200 | 0 | 0 | 0 | 200 |
| BA under 3 m² | 0 | 200 | 0 | 0 | 0 | 200 |
| BED reached only through a bedroom or bathroom | 3575 | 2150 | 3164 | 3525 | 3953 | 16367 |
| BED rooms (all have no closet) | 9590 | 6815 | 9063 | 13359 | 13192 | 52019 |
| DEN reached only through a bedroom or bathroom | 400 | 400 | 400 | 800 | 400 | 2400 |
| KIT reached only through a bedroom or bathroom | 2375 | 1350 | 2364 | 1925 | 3153 | 11167 |
| KIT snapped to nothing (under 0.3 m wide) | 1598 | 0 | 1626 | 0 | 1598 | 4822 |
| KIT under 4 m² | 1598 | 0 | 1626 | 0 | 1598 | 4822 |
| LIV longer than 2.5 times its width | 0 | 45 | 0 | 0 | 0 | 45 |
| LIV reached only through a bedroom or bathroom | 2375 | 1350 | 2364 | 1925 | 3153 | 11167 |
| LIV under 10 m² | 0 | 713 | 0 | 976 | 0 | 1689 |
| W/D reached only through a bedroom or bathroom | 2775 | 1750 | 2764 | 2725 | 3553 | 13567 |
| windows that hit no room (drawn as a shop) | 0 | 0 | 0 | 0 | 0 | 0 |
| homes in all | 5194 | 5363 | 5395 | 9900 | 8816 | 34668 |

### What makes no sense in a real Vancouver flat

1. **Walls move after the plan is made.** Each wall that meets the glass snaps to the nearest mullion, room by room and face by face. Before the snap no plan has an overlap. After it, rooms overlap on almost every floor, and some rooms shrink to nothing. In the point, corner and stepped towers, 4822 one-bed kitchens end up under 0.3 m wide. In the slim tower, 200 baths do.
2. **Two homes overlap** on slim, pair and stepped floors. Point and corner overlaps are between rooms of one home. The figures in `stimming-3nk2` (84 to 96%) count any two rooms, so they read higher than homes alone.
3. **Living rooms behind a bathroom or bedroom.** In 11167 of 34668 homes the walk from the entry to the kitchen and living room goes through a bedroom or a bath. A common cause: in two-bed corner suites the entry sits in the short return, cut off by its bath.
4. **No bedroom has a closet.** The plans have no closet room, and no layout places a wardrobe. All 52019 bedrooms.
5. **No room has a real door.** The plans hold no doors. The shader paints one doorway on the back wall where a size rule allows it (about 61% of rooms), with a made-up hall behind it.
6. **Dens are never seen.** No den of the 3517 touches the glass.
7. **Baths by the glass.** 1600 baths have a window. The shader knows no bath, so it draws each as a study with a computer desk. The same code would do this to any entry or washer room with glass (`USE` in `vancouver.js` maps every unknown name to 5).
8. **Small kitchens and living rooms.** 713 slim and 976 pair living rooms are under 10 m². Two thirds of kitchens have no window.
9. **Penthouse** plans repeat: one layout per tower kind, apart from the slim and pair ones which have a few sizes.

Not found: no window looks into empty space, no plan leaves a home without a bathroom or kitchen, no bedroom lacks a window.

## 2. Slots

The room frame: x runs from the left wall, z is 0 at the front glass and negative inward, y up. `W` is the inside width (room width minus 0.24 m). `s` is the chosen side, -1 left or 1 right; it moves off a glass wall when only one side is glass.

A room asks for at most 8 sets (`rmAsk`) and draws at most 30 boxes and 6 balls. A set is at most 22 boxes (`SET_MAX`). 93 set rows exist in `sets.js`.

### Which layout a room gets

| Room use | Layout | Share |
|---|---|---|
| Kitchen (3) | Counter, fridge, island | all |
| Bedroom (2) | Bed, bedside piece | all |
| Dining (4) | Table, table top piece | all |
| Study (5, only windowed baths today) | Study desk 30%, computer desk 70% | all |
| Living (1), TV light | TV and sofa | 15% |
| Living, other light | Sofa group 78%, dining 10%, desk 12% | 85% |

Rare layouts replace these: disco ball 1.4%, unicorn 0.12%, one of 33 finds 2.5%, monitor wall 1.8%, dust sheets 1.8%.

### What the shader is told (rooms with a window)

| Use | Rooms | Width inside m | Depth m | Plan rooms in it |
|---|---|---|---|---|
| living (1) | 34668 | 2.8 to 9.6 | 2.9 to 6.2 | LIV 100% |
| bed (2) | 52019 | 2.8 to 6.5 | 3.0 to 6.2 | BED 100% |
| kitchen (3) | 11385 | 2.8 to 3.1 | 5.0 to 11.6 | KIT 100% |
| dining (4) | 2400 | 2.8 to 6.5 | 4.2 to 5.9 | DIN 100% |
| study (5) | 1600 | 2.9 to 3.0 | 2.9 to 2.9 | BA 100% |

### Slot gates (share of rooms where the size and glass rules allow the slot)

| Gate | Point | Slim | Corner | Pair | Stepped | All |
|---|---|---|---|---|---|---|
| one side wall glass | 23% | 24% | 23% | 26% | 24% | 25% of 102072 |
| both side walls glass | 0% | 0% | 0% | 0% | 0% | 0% of 102072 |
| a doorway can show | 62% | 61% | 61% | 60% | 60% | 61% of 90687 |
| TV on a side wall | 100% | 100% | 100% | 100% | 100% | 100% of 34668 |
| armchair | 100% | 100% | 100% | 100% | 100% | 100% of 34668 |
| bookcase beside the sofa | 92% | 57% | 71% | 52% | 86% | 70% of 34668 |
| rare finds | 35% | 58% | 55% | 62% | 18% | 45% of 34668 |
| monitor wall or dust sheets | 35% | 44% | 55% | 62% | 18% | 43% of 34668 |
| back corner piece | 100% | 100% | 100% | 100% | 100% | 100% of 90687 |
| bedside piece | 46% | 74% | 68% | 36% | 69% | 57% of 52019 |
| island | 0% | 53% | 0% | 0% | 100% | 39% of 11385 |

### Floor furniture (boxes and balls from `tSets`)

| Slot | Where | Clear space (W x depth x height, m) | Used by, and gate | Fills today | Could fill next |
|---|---|---|---|---|---|
| Sofa | Side wall `s`, centre `zc` | 0.9 x 2.0 x 0.85 | Living; TV room with W > 2.5 | 1 sofa | Sectional, loveseat, chaise |
| Armchair | Wall `-s`, z -1.4 | 0.8 x 0.8 x 0.92 | Living, not both sides glass | 1 | Wing chair, rocker, beanbag |
| Low table | Middle, `zc` | 0.6 x 0.9 x 0.4 | Living, TV | 1 | Round table, trunk, puzzle table |
| Bed | Head on wall `s` | 2.05 x 2.05 x 1.1 (with stand) | Bedroom | 1 double | Single, bunk, crib, mattress on floor |
| Dining table and 4 chairs | Middle, `zc` | 1.4 x 1.9 x 0.95 | Dining | 1 | Round table, bar with stools, laid for two |
| Kitchen island | 1.65 to 2.65 m from the back | 1.7 x 1.0 x 0.96 | Kitchen, depth > 4.2 and W > 3 (slim 53%, stepped all, others never) | 1, wood or white | Peninsula, breakfast bar |
| TV and sofa, narrow | Back wall | 1.8 x 3.1 x 1.45 | TV room with W ≤ 2.5 (never, at today's sizes) | 1 | Projector |

### Slot picks (one of eight per shelf, boxes and balls)

The item names are read from the box shapes. Each pick is empty 18% of the time. Shelves 0 and 1 show a lava lamp instead in about 15% of rooms.

| Slot | Where | Clear space | Used by | Eight items (rows) | Could fill next |
|---|---|---|---|---|---|
| Window corner | 0.36 m from the far side wall, z -0.5 | 0.5 x 0.5, to 1.75 | Every home room | 3 plants of three heights, tiered stand, pouf, stool with books, bar stand, red case (0 to 7) | Telescope, easel, floor lamp, reading chair |
| Back corner | 0.3 m from wall `s`, z back + 0.28 | 0.6 x 0.4, to 1.9 | Home rooms but kitchens, W > 2.6 | 2 plants, floor lamp, guitar, boxes, speaker, coat stand, tall shelf (8 to 15) | Wardrobe, cello, clothes rack, cat tree |
| Table top | On the low or dining table | 0.4 x 0.3 | Living, dining | Laptop, lamp, plant and cups, candles, board, books, yellow ball, console (16 to 23) | Cake, flowers, two plates, baby monitor |
| Bedside | Across the room from the head wall | 0.5 x 1.2, to 1.65 | Bedroom, W > 3 and not both glass | 2 dressers, cot, record player, red trunk, desk with screen, stacked unit, plant shelf (24 to 31) | Narrow stand, hamper, crib |

### Wall furniture

| Slot | Where | Clear space | Used by | Fills today | Could fill next |
|---|---|---|---|---|---|
| Kitchen counter, cupboards, fridge | Back wall, full width | 0.7 deep, to 2.1 | Kitchen | Wood or white | Open shelves, range hood, fridge magnets |
| TV unit | Side wall `s` | 0.42 x 1.8, screen 0.75 to 1.45 | TV room | 1 unit, 8 programmes | Wall-mounted, aquarium wall |
| Bookcase | Side wall `s`, z 0 end (rows 85) | 1.2 x 0.32, to 1.9 | Living with W > 4.2 (60%), study | 1 | Record shelf, plant wall |
| Study desk | Side wall `s` | 1.3 x 1.4, to 1.35 | Study | 1 | Sewing table, drafting table |
| Computer desk | Side wall `s` | 1.36 x 1.6, to 1.3 | Study | 1 with RGB strip | Music desk |
| Odd piece (flat card) | 0.35 m off the back wall | about 1.5 x 0.4 | Living or bedroom with no doorway, 19% of those | Piano, bike, easel, aquarium, drums, plant rack | 14 more drawn silhouettes are never picked, among them crib, wardrobe and bunk bed |

### Wall art (painted on the back wall only)

| Slot | Where | Clear space | Used by | Variants | Could fill next |
|---|---|---|---|---|---|
| Picture | Centre or beside the doorway, y 1.55 | up to 1.7 x 0.96 | 75% of home rooms | 7 hangs (single, three in a row, grid, large, tall, wide, round mirror) in 8 styles | Family photos, child's drawings, calendar, poster |
| Feature wall | Whole back wall above 0.12 m | full wall | 25% of home rooms | Colour, slats, brick, tile, paper (4 patterns), panelling | Gallery wall, shelves |
| Clock | Over the doorway, y 2.33 | 0.22 round | 45% of rooms with a doorway | 1, real time | |
| Switch | Beside the doorway | small | Rooms with a doorway | 1 | |

Also per room: 5 paint colours, 5 ceilings (plain, cornice, beams, concrete, rose), a plank floor and a rug.

Side walls hold no art. They carry furniture or glass.

### Ceiling and lamp

One fixture per room. Its set follows the **colour of the light**, not the room use.

| Light | Share of lights | Fixtures it may pick |
|---|---|---|
| Warm | 60% | All 19; under-cabinet (11) becomes a globe |
| Cool | 25% | Downlights, track, flush, under-cabinet, cluster |
| TV | 15% | Arc, table, cove, fairy lights, neon ring, tripod |

| Fixture group | Where | Drawn as | Clear space |
|---|---|---|---|
| Pendants (globe, drum, cluster, chandelier, cone, lantern, bulb) | Ceiling, 0.45 to 0.7 m drop, x random, z -0.62 depth | Card that turns to the eye | 0.6 round |
| Standing lamps (arc, tripod, table, desk) | Fixed height, z -0.45 to -0.8 depth | Card that turns to the eye | 0.4 round; ignores furniture |
| Downlights, track, flush | Ceiling | Painted discs on the ceiling | none |
| Cove, under-cabinet, fairy lights, neon ring | Back wall | Painted on the wall | hidden by tall furniture |
| Grow light | z back + 0.4, y 1.85 | Flat bar, does not turn | 1.0 wide |

There is one light per room and no second lamp. The fidelity plan asked for two light sources.

### Sill and window

| Slot | Where | Clear space | Used by | Variants | Drawn as | Could fill next |
|---|---|---|---|---|---|---|
| Sill or low shelf | One per window bay, z -0.2; y 0.83 over a spandrel, else a shelf at 0.44 | 0.7 wide | About 60% of bays | 10 small things, 4 that stay lit at night | Flat card | Vase, snow globe, birdcage, menorah, jack-o'-lantern |
| Hanging star | One per bay, 0.62 below the ceiling | 0.9 x 1.2 | 3.5% of bays | 2 colours | Flat card | Mobile, plant hanger, wind chime |
| Blind or curtain | The window | whole pane | By window state | Cloth or slats, 4 dyes | Flat layer | Sheer, half-drawn roller |
| Breath on glass | Foot of the pane | | Some panes | | Flat layer | Handprint, finger drawing |

### Balcony (real geometry)

Depth is 1.4 m: `o` runs from -0.7 at the glass to 0.7 at the rail, `u` along the balcony. A balcony holds `floor(width / 1.8)` things, 1 to 3, at free spacing. One in five is bare.

| Tower | Face balconies per tower | Width m | Start with a shared corner | Corner nooks per tower | Nook width m |
|---|---|---|---|---|---|
| Point | 248.0 | 6.0 to 7.9 | 25% | 62.0 | 3.2 to 3.2 |
| Slim | 296.0 | 5.8 to 8.4 | 38% | 37.0 | 3.0 to 3.0 |
| Corner | 324.0 | 6.1 to 8.4 | 33% | 0.0 |  |
| Pair | 294.0 | 6.1 to 8.0 | 33% | 98.0 | 3.0 to 3.0 |
| Stepped | 256.0 | 6.0 to 8.2 | 30% | 50.0 | 3.2 to 3.2 |

| Slot | Where | Width needed (m) | Variants today | Could fill next |
|---|---|---|---|---|
| Floor places (1 to 3) | Along `u` | 0.6 to 1.75 | Plant, tree, planters, chairs, lounge, herbs, bike, laundry, grill, bins, egg chair, parasol, hanging chair, board or skis (14) | Telescope, kettle grill, cat tree, kayak, winter cover, child's toys, shoes, watering can |
| Corner nook | Notched corner, 3.0 to 3.2 square | | plant, tree, chairs, lounge, grill, bins, bike | A garden corner |
| String lights | Rail or soffit, about 40% | full width | Swags, crossings, wound rail, icicles, LED strip, fitted fixtures (6) | |
| Wall lamp | By the door, about 1 in 7, never within 3 floors | 0.25 | Arm lamp, tube, box (3) | |

There are no fixed places by the glass, by the rail or hanging. No slot knows which room is behind it, and no slot keeps clear of the door.

### People and animals

| Slot | Where | Used by | Variants | Drawn as | Could fill next |
|---|---|---|---|---|---|
| Person at home | z -0.95, x random in the middle | 44% of lit home rooms | 41 shared poses; the room use picks, in three rarities | Card that turns | Two linked figures; a person at a set place (bed, desk, sink) |
| Lit fir | Same slot | 6.6% of living rooms | 1 | Card that turns | Seasonal set |
| Cat | 0.16 m behind the glass, its own window only | 6% of home windows | 3 poses, half behind cloth | Flat card | A cat that walks between bays |
| Person on balcony | Balcony floor | 16% of balconies | 26 picks from the shared poses | Card that turns | Blender figures |
| Pet on balcony | Balcony floor | 6% | 3 cat poses and a dog | Card that turns | Bird on the rail |

The person takes no notice of furniture: it can stand inside a table or a bed.

## 3. Conflicts

### Measured

| Layout | Collision | Share | Rooms (expected) |
|---|---|---|---|
| tv | back corner tall at the back wall | 62% | 3250 |
| tv | sofa into window corner | 32% | 1674 |
| tv | TV into back corner | 7.0% | 366 |
| living | bookcase into back corner | 70% | 16157 |
| living | bookcase tall at the back wall | 70% | 16157 |
| living | back corner tall at the back wall | 63% | 14366 |
| living | sofa into back corner | 39% | 8899 |
| living | low table into table top | 13% | 2873 |
| dining | back corner tall at the back wall | 62% | 3342 |
| dining | dining table into table top | 13% | 668 |
| study | bookcase into back corner | 100% | 1541 |
| study | bookcase tall at the back wall | 100% | 1541 |
| study | back corner tall at the back wall | 62% | 963 |
| computer | back corner tall at the back wall | 62% | 2247 |
| bed | back corner tall at the back wall | 63% | 32512 |
| bed | bedside into window corner | 3.2% | 1658 |

Read "bookcase into back corner" as: the corner pick and the bookcase ask for the same floor. "Tall at the back wall" means a piece over 1.4 m within 0.6 m of the back wall, where it can cover wide art, the cove strip and the fairy lights.

### From the code, not counted

- **Kitchen cupboards cover the art.** Cupboards span the whole back wall from 1.45 to 2.1 m. Art is still painted behind them at 1.55 m.
- **Lamp in furniture.** Standing lamps and the grow bar take their place from the room size only.
- **Person in furniture.** See above.
- **Odd card against sofa or bed.** The card stands mid-width, 0.35 m off the back wall, whatever stands there.
- **Window corner and sill.** The corner pick at z -0.5 and the sill card at z -0.2 can stack in the view.
- **Balcony nooks.** `docs/plans/sonder-items.md` reports crowding at corners. Not checked here.

### Slots on glass walls

A quarter of rooms have glass on one side wall (25% of 102072); none has glass on both. `s` then moves the large pieces to the solid side. Three slots stand on `-s`, which is the glass side in such a room: the armchair, the bedside pick and the window corner.

### Flat cards that look wrong from the side

| Card | Wrong when | Note |
|---|---|---|
| Odd piece (piano, bike, easel, aquarium, drums, rack) | Yaw past about 45° | The largest cards. A piano turns into a line |
| Sill things and glowing things | Side faces of a corner room | Small; reads at near range only |
| Paper star | Same | |
| Grow bar | Same | |
| Cat | Shows only through its own window | |

Lamps, people and balcony figures turn to the eye and are fine.

## 4. Gaps

Ranked by what a viewer at 60 to 200 m would notice. The ranking is judgement, not a measurement. "Box" means the room shader must draw it as boxes or painted shapes. "Blender" means a modelled piece would help.

| Rank | Gap | Why it shows | How |
|---|---|---|---|
| 1 | A second light in a room (lamp plus ceiling, or a lit corner) | Light is what reads first at range | Box |
| 2 | A bathroom: small, frosted, bright | A new window type across every tower, and it ends the desk in the bath | Box |
| 3 | Balcony things that belong to the home behind | Balconies are the only true depth in the view | Blender |
| 4 | A home's state over the night (boxes then furniture, table for two then one) | The core of `stimming-6jzj`; seen on a second look | Box |
| 5 | Better balcony furniture and plants | Silhouettes against lit glass | Blender |
| 6 | Balcony people with a pose that holds from any side | People are what the eye looks for | Blender |
| 7 | Rooftop equipment: cleaning rig, cooling units, stair core | Skyline shape | Blender |
| 8 | Wardrobe wall in bedrooms | A large flat shape; bedrooms hold two in five windows | Box |
| 9 | Home-linked slots: the same home's sofa, lamp and colour from room to room | Makes a home read as one | Box |
| 10 | Figures at set places (at the sink, in bed, at the desk) | Poses read at 100 m when they fit the furniture | Box |
| 11 | Side-wall art and shelves | Seen only at a yaw | Box |
| 12 | Entry things (coats, shoes, a bike) | Seen only through the doorway | Box |

Towers and rooms keep following the plan, so Blender stays with balcony pieces, rooftop equipment and people. The triangle budget in `docs/plans/sonder-fidelity.md` (30k more per near tower) applies.

## 5. Decisions for Tom

1. May `shared/megacity` change so the floor plans are fixed (`stimming-3nk2`)? It means one snap per shared wall, and an entry that reaches the living room.
2. Windowed baths: a real bathroom window, or move the bath off the glass?
3. Dens and closets: give the den a window, turn it into a closet, or leave both unseen?
4. Should the fixture follow the room use (kitchen lights in kitchens) instead of the light colour?
5. Blender for balcony pieces, rooftop equipment and people: yes or no?
