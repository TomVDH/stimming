# Sonder: floor plans and procedural slots

Status: draft, for Tom · Bean: `stimming-qpup` · Plans rebuilt by `stimming-3nk2` (2026-12-17); plates made about 4 m wider after that, so the tables show the smaller plates and the sheets the new ones · Feeds: `stimming-3nk2`, `stimming-rtvx`, `stimming-jl5z`, `stimming-1d7i`, `stimming-6jzj`

Every count comes from `node tools/sonder-slots.mjs` (seeds 1 to 200 per tower kind, balconies seeds 1 to 20, each kind's own floor count). The sheets come from the same tool with `--svg` (seed 3). The tables show the plans after the rebuild in `stimming-3nk2`. Counts in the prose of sections 2 to 4 are from before it, unless a line says otherwise.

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
| Point | 999 | 6400 | 5.0 | 61% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |
| Slim | 1000 | 7600 | 4.6 | 64% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |
| Corner | 998 | 5600 | 4.3 | 65% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |
| Pair | 1976 | 10200 | 4.4 | 55% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |
| Stepped | 1249 | 6800 | 4.8 | 62% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |

### Suite types

| Tower | Type | Count | Share | Area m² (least, median, most) | Room sets (share) |
|---|---|---|---|---|---|
| Point | studio | 1369 | 27% | 45.2, 45.2, 46.7 | BA CL ENT LIV W/D (100%) |
| Point | 2bed | 1277 | 25% | 95.2, 106.8, 129.4 | BA BA BA BED BED CL CL CL CL CL ENT LIV (24%); BA BA BA BA BED BED CL CL CL CL CL ENT LIV W/D (19%); BA BA BA BED BED CL CL CL ENT LIV (17%) |
| Point | 1bed | 1266 | 25% | 45.2, 83.4, 106.0 | BA BA BED CL ENT LIV (46%); BA BED CL ENT LIV (42%); BA BA BED CL CL CL CL ENT LIV (9.6%) |
| Point | 3bed | 732 | 15% | 117.8, 118.6, 152.7 | BA BA BA BA BED BED BED CL CL CL CL ENT HAL LIV (31%); BA BA BA BED BED BED CL CL ENT HAL LIV (30%); BA BA BA BA BED BED BED CL CL CL ENT LIV (13%) |
| Point | penthouse | 400 | 7.9% | 265.5, 265.5, 265.5 | BA BA BA BA BA BA BA BA BED BED BED BED BED CL CL CL CL CL CL DEN ENT HAL LIV W/D W/D (47%); BA BA BA BA BA BA BA BA BED BED BED BED BED BED CL CL CL CL CL CL DEN ENT HAL LIV W/D W/D (30%); BA BA BA BA BA BA BA BA BED BED BED BED BED CL CL CL CL CL DEN ENT HAL LIV W/D W/D W/D (24%) |
| Slim | 2bed | 1943 | 42% | 61.0, 79.0, 107.3 | BA BA BED BED CL ENT LIV (76%); BA BA BA BED BED CL ENT LIV W/D (12%); BA BA BED BED CL ENT HAL LIV (6.6%) |
| Slim | 1bed | 1283 | 28% | 40.7, 58.7, 79.0 | BA BED ENT LIV (86%); BA BA BED CL CL ENT LIV (14%) |
| Slim | 3bed | 551 | 12% | 89.2, 99.3, 119.7 | BA BA BA BED BED BED CL CL ENT LIV (72%); BA BA BA BED BED BED CL CL ENT HAL LIV (16%); BA BA BA BA BED BED BED BED CL CL CL ENT LIV (11%) |
| Slim | penthouse | 400 | 8.7% | 177.7, 236.4, 236.4 | BA BA BA BA BA BA BA BA BED BED BED BED BED CL CL CL CL CL CL CL DEN DIN ENT LIV W/D (27%); BA BA BA BA BA BA BED BED BED CL CL CL CL DEN ENT LIV W/D W/D (26%); BA BA BA BA BA BA BED BED BED BED CL CL CL CL CL DEN ENT LIV W/D (24%) |
| Slim | studio | 268 | 5.8% | 40.7, 40.7, 40.7 | BA CL ENT LIV W/D (100%) |
| Slim | 1bed+den | 169 | 3.7% | 61.0, 61.0, 61.0 | BA BA BED CL DEN ENT HAL LIV (100%) |
| Corner | 2bed | 1790 | 42% | 65.0, 113.6, 135.3 | BA BA BA BED BED CL CL ENT LIV (34%); BA BA BA BA BED BED CL CL CL ENT LIV (29%); BA BA BA BED BED CL CL DEN ENT LIV W/D W/D (14%) |
| Corner | 1bed | 883 | 21% | 43.3, 88.6, 88.6 | BA BA BED CL ENT LIV (90%); BA BED ENT LIV (9.7%) |
| Corner | studio | 565 | 13% | 43.3, 43.3, 43.3 | BA CL ENT LIV W/D (100%) |
| Corner | 3bed | 548 | 13% | 132.0, 135.3, 135.3 | BA BA BA BED BED BED CL CL ENT HAL LIV (45%); BA BA BA BA BA BED BED BED CL CL CL CL ENT LIV (39%); BA BA BA BA BED BED BED CL CL CL ENT HAL LIV (15%) |
| Corner | penthouse | 400 | 9.3% | 262.8, 262.8, 262.8 | BA BA BA BA BA BA BA BED BED BED BED CL CL CL CL CL CL DEN ENT HAL LIV W/D W/D (52%); BA BA BA BA BA BA BA BED BED BED BED BED CL CL CL CL CL DEN ENT HAL LIV W/D W/D (48%) |
| Corner | 1bed+den | 109 | 2.5% | 65.0, 113.6, 113.6 | BA BA BED CL CL CL DEN ENT LIV W/D (79%); BA BA BED CL DEN ENT HAL LIV (21%) |
| Pair | 2bed | 3004 | 35% | 61.0, 89.1, 109.5 | BA BA BED BED CL ENT LIV (61%); BA BA BA BED BED CL CL CL ENT LIV (16%); BA BA BED BED CL ENT HAL LIV (15%) |
| Pair | 1bed | 2643 | 31% | 40.7, 68.8, 89.6 | BA BED ENT LIV (86%); BA BA BED CL CL ENT LIV (14%) |
| Pair | 3bed | 1039 | 12% | 99.1, 100.0, 109.5 | BA BA BA BED BED BED CL CL ENT LIV (71%); BA BA BA BED BED BED CL CL ENT HAL LIV (29%) |
| Pair | studio | 1037 | 12% | 40.7, 40.7, 40.7 | BA CL ENT LIV W/D (100%) |
| Pair | penthouse | 800 | 9.3% | 188.7, 218.2, 218.2 | BA BA BA BA BA BA BA BA BED BED BED BED BED CL CL CL CL CL CL CL DEN DIN ENT LIV W/D (26%); BA BA BA BA BA BA BED BED BED BED CL CL CL CL CL DEN ENT LIV W/D (26%); BA BA BA BA BA BA BED BED BED CL CL CL CL DEN ENT LIV W/D W/D (24%) |
| Pair | 1bed+den | 92 | 1.1% | 61.0, 61.0, 61.0 | BA BA BED CL DEN ENT HAL LIV (100%) |
| Stepped | 2bed | 1735 | 29% | 76.9, 106.3, 129.7 | BA BA BA BED BED CL CL CL ENT LIV (22%); BA BA BA BA BED BED CL CL CL CL CL ENT LIV W/D (20%); BA BA BED BED CL ENT LIV (16%) |
| Stepped | 1bed | 1687 | 28% | 45.0, 74.2, 106.3 | BA BED CL ENT LIV (47%); BA BED ENT LIV (20%); BA BA BED CL ENT LIV (19%) |
| Stepped | studio | 1364 | 23% | 45.0, 46.7, 46.7 | BA CL ENT LIV W/D (100%) |
| Stepped | 3bed | 858 | 14% | 94.6, 120.1, 153.0 | BA BA BA BA BED BED BED CL CL CL CL ENT HAL LIV (39%); BA BA BA BED BED BED CL CL ENT LIV (14%); BA BA BA BED BED BED CL CL ENT HAL LIV (12%) |
| Stepped | penthouse | 400 | 6.6% | 162.8, 162.8, 164.3 | BA BA BA BA BED BED BED BED CL CL CL DEN ENT LIV (96%); BA BA BA BA BA BED BED BED BED CL CL CL CL DEN DIN ENT LIV (4.5%) |

### Rooms (all towers)

| Room | Count | Short side m | Long side m | Area m² (least, median, most) | Has a window | Wraps a notch | Lit windows share |
|---|---|---|---|---|---|---|---|
| LIV | 28612 | 3.0 to 6.6 | 6.0 to 13.5 | 20.3, 49.0, 84.9 | 100% | 28% | 65% |
| BED | 49271 | 2.8 to 4.5 | 3.2 to 7.0 | 9.6, 12.3, 28.8 | 100% | 13% | 33% |
| BA | 70730 | 1.5 to 2.6 | 1.7 to 4.6 | 2.7, 4.0, 9.5 | 0% | 0% | 0% |
| CL | 54018 | 0.9 to 2.6 | 1.5 to 4.2 | 1.8, 3.8, 10.9 | 0% | 0% | 0% |
| ENT | 28612 | 1.2 to 1.7 | 1.6 to 4.6 | 2.4, 4.0, 6.3 | 0% | 0% | 0% |
| W/D | 9650 | 0.9 to 1.4 | 1.6 to 2.8 | 2.2, 2.6, 3.7 | 0% | 0% | 0% |
| HAL | 3928 | 1.2 to 1.2 | 6.0 to 12.5 | 7.2, 7.5, 14.9 | 0% | 0% | 0% |
| DEN | 3121 | 2.8 to 3.2 | 2.8 to 4.0 | 7.9, 10.9, 13.0 | 100% | 0% | 2.0% |
| DIN | 618 | 3.0 to 3.3 | 4.4 to 5.4 | 14.5, 17.1, 17.1 | 100% | 0% | 0.3% |

### Faults (counts over all plans)

| Fault | Point | Slim | Corner | Pair | Stepped | All |
|---|---|---|---|---|---|---|
| BA reached only through a bedroom or bathroom | 1541 | 3573 | 1980 | 5946 | 1523 | 14563 |
| BA under 1.5 m wide | 92 | 197 | 0 | 0 | 0 | 289 |
| BA under 3 m² | 2018 | 200 | 2930 | 800 | 2205 | 8153 |
| BED reached only through a bedroom or bathroom | 1167 | 2581 | 816 | 3913 | 1575 | 10052 |
| BED with no closet beside it | 2675 | 4268 | 3258 | 7528 | 2701 | 20430 |
| CL reached only through a bedroom or bathroom | 5882 | 4940 | 5477 | 9435 | 6942 | 32676 |
| DEN reached only through a bedroom or bathroom | 400 | 400 | 200 | 800 | 200 | 2000 |
| DIN reached only through a bedroom or bathroom | 0 | 0 | 0 | 0 | 18 | 18 |
| LIV longer than 2.5 times its width | 1598 | 0 | 132 | 3152 | 800 | 5682 |
| LIV reached only through a bedroom or bathroom | 0 | 0 | 0 | 0 | 400 | 400 |
| W/D reached only through a bedroom or bathroom | 511 | 748 | 302 | 1214 | 221 | 2996 |
| home whose entry does not meet the corridor | 0 | 0 | 16 | 0 | 0 | 16 |
| windows that hit no room (drawn as a shop) | 0 | 0 | 0 | 0 | 0 | 0 |
| homes in all | 5044 | 4614 | 4295 | 8615 | 6044 | 28612 |

### How the plans work now (`stimming-3nk2`)

1. **Walls start on the mullions.** The generator reads each face's mullions and cuts every glass room there. Nothing snaps afterwards. No two rooms overlap, on any floor.
2. **Corner great rooms.** Each corner home opens with a living room that wraps the corner, often 40 to 65 m². Where it reaches past the ring, the space it leaves becomes the entry and a powder room, or corridor.
3. **Open kitchens.** Every living room is open: its kitchen counter stands on its back wall, with an island when the room is deeper than 5.4 m. There is no kitchen room.
4. **A living room is larger than every bedroom of its home.** Rooms follow real Vancouver suite plans (Central Plan C, Brookland B2): a bedroom is 10 to 15 m², 22 in a penthouse. A larger bedroom gives an inner strip to an ensuite, a walk-in closet and the laundry. The strip's end at the glass stays with the bedroom as a 1.2 m niche, so no bath or closet has a window. A penthouse master that is still too large gives its far bay to a den with a window. A den is one bay, about 8 to 13 m², never a corner (Tom, 2026-12-17).
5. **Bedrooms sit in the bays.** Each takes one or two bays of glass. Behind it: the entry, an ensuite bath, a closet or the laundry. Two or more bedrooms side by side share a 1.2 m hall behind them, where the band is 6.4 m deep or more (Tom, 2026-12-17).
6. **Dense low, spacious high.** Four plan variants run from dense (about 6.5 homes a floor, studios and one-beds) to spacious (4 homes, two- and three-beds). A floor takes its variant by height, with some spread.
7. **Doorways lead somewhere real.** A doorway shows only where one room of the same home lies behind its whole span: the entry with the front door, a hall with doors on its far wall, a bath or a closet. Living rooms show none.
8. **A notched corner keeps its balcony in the notch.** The plan sheets draw a living room and its wing as one room.

Left as known faults:

1. **Shallow bands have no hall.** Under 6.4 m deep (slim and pair sides, the stepped upper stack), a second bedroom can open off the first. Ensuites and closets open off bedrooms by design.
2. **Thin baths** on the slim and pair towers: 1000 plans have a bath under 3 m².
3. **Stepped penthouse.** Its entry faces the lobby behind a bedroom, so the walk to the living room passes one.
4. **Notched corners.** The main part of a living room that wraps a notch can be 3 m wide; the wing makes the room whole.

## 2. Slots

This section describes the placement before `stimming-zx6i` (2026-12-17). `shared/megacity/near/layout.js` now places the furniture, and its test finds no overlaps.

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
| living (1) | 28612 | 2.8 to 13.3 | 2.9 to 9.3 | LIV 100% |
| bed (2) | 49271 | 2.8 to 6.7 | 2.7 to 5.3 | BED 100% |
| kitchen (3) | 0 |  |  |  |
| dining (4) | 618 | 2.8 to 3.0 | 4.3 to 5.3 | DIN 100% |
| study (5) | 3121 | 2.6 to 3.1 | 2.7 to 3.9 | DEN 100% |

### Slot gates (share of rooms where the size and glass rules allow the slot)

| Gate | Point | Slim | Corner | Pair | Stepped | All |
|---|---|---|---|---|---|---|
| one side wall glass | 29% | 28% | 30% | 32% | 32% | 30% of 81622 |
| both side walls glass | 0% | 0% | 0% | 0% | 0% | 0% of 81622 |
| a doorway can show | 59% | 64% | 61% | 62% | 57% | 61% of 81622 |
| TV on a side wall | 100% | 100% | 100% | 100% | 100% | 100% of 28612 |
| armchair | 100% | 100% | 100% | 100% | 100% | 100% of 28612 |
| bookcase beside the sofa | 98% | 81% | 98% | 64% | 99% | 85% of 28612 |
| rare finds | 68% | 97% | 100% | 96% | 87% | 90% of 28612 |
| monitor wall or dust sheets | 68% | 79% | 100% | 96% | 87% | 87% of 28612 |
| back corner piece | 100% | 100% | 97% | 100% | 97% | 99% of 81622 |
| bedside piece | 17% | 68% | 43% | 15% | 43% | 35% of 49271 |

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
| tv | back corner tall at the back wall | 62% | 2682 |
| tv | sofa into window corner | 7.3% | 313 |
| living | bookcase into back corner | 85% | 16179 |
| living | bookcase tall at the back wall | 85% | 16179 |
| living | back corner tall at the back wall | 63% | 11856 |
| living | low table into table top | 13% | 2371 |
| living | sofa into back corner | 7.4% | 1411 |
| dining | back corner tall at the back wall | 62% | 1906 |
| dining | dining table into table top | 13% | 381 |
| study | bookcase into back corner | 100% | 1326 |
| study | bookcase tall at the back wall | 100% | 1326 |
| study | back corner tall at the back wall | 62% | 829 |
| computer | back corner tall at the back wall | 62% | 1934 |
| bed | back corner tall at the back wall | 63% | 30033 |
| bed | bedside into window corner | 4.6% | 2189 |
| bed | bed into back corner | 2.3% | 1088 |

The tool does not model the open kitchen yet: an open living room skips the back-corner slot and stands its sofa group in front of the counter, so its living rows read high.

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

1. Should the fixture follow the room use (kitchen lights in kitchens) instead of the light colour?
2. Blender for balcony pieces, rooftop equipment and people: yes or no?
