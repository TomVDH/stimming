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
| Point | 999 | 6400 | 5.0 | 29% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |
| Slim | 1000 | 7600 | 4.6 | 50% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |
| Corner | 998 | 5600 | 4.3 | 8.7% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |
| Pair | 1976 | 10200 | 4.4 | 28% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |
| Stepped | 1249 | 6800 | 4.8 | 42% | 0% | 0.0 m² | 0% | 0.0 m² | 0% |

### Suite types

| Tower | Type | Count | Share | Area m² (least, median, most) | Room sets (share) |
|---|---|---|---|---|---|
| Point | 2bed | 1392 | 28% | 95.2, 117.8, 152.7 | BA BA BED BED CL CL CL ENT LIV W/D (26%); BA BA BED BED CL CL CL CL ENT LIV W/D (23%); BA BA BED BED ENT HAL LIV (19%) |
| Point | studio | 1361 | 27% | 45.2, 45.2, 46.7 | BA CL ENT LIV W/D (100%) |
| Point | 1bed | 1266 | 25% | 45.2, 83.4, 106.0 | BA BED ENT LIV (49%); BA BED ENT LIV W/D (42%); BA BA BED CL CL CL ENT LIV W/D (4.9%) |
| Point | 3bed | 625 | 12% | 117.8, 118.6, 152.7 | BA BA BED BED BED CL ENT HAL LIV W/D (48%); BA BA BED BED BED CL CL ENT HAL LIV W/D (37%); BA BA BED BED BED ENT HAL LIV W/D (10%) |
| Point | penthouse | 400 | 7.9% | 265.5, 265.5, 265.5 | BA BA BED BED BED BED BED CL CL CL ENT HAL HAL HAL HAL LIV W/D (71%); BA BA BED BED BED BED BED BED CL CL CL CL ENT HAL HAL HAL HAL LIV W/D (30%) |
| Slim | 2bed | 1924 | 42% | 68.0, 79.0, 119.7 | BA BA BED BED ENT LIV W/D (76%); BA BA BED BED CL CL ENT LIV W/D (14%); BA BA BED BED CL CL CL ENT LIV W/D (9.4%) |
| Slim | 1bed | 1287 | 28% | 40.7, 58.6, 79.0 | BA BED ENT LIV (85%); BA BA BED CL ENT LIV W/D (15%) |
| Slim | 3bed | 434 | 9.4% | 89.2, 99.3, 119.7 | BA BED BED BED ENT HAL LIV (54%); BA BA BED BED BED CL ENT HAL LIV W/D (35%); BA BA BED BED BED CL CL ENT HAL LIV W/D (5.5%) |
| Slim | penthouse | 400 | 8.7% | 177.7, 236.4, 236.4 | BA BA BED BED BED BED CL CL DIN ENT HAL HAL HAL LIV W/D (27%); BA BA BED BED BED CL CL ENT HAL HAL LIV W/D (26%); BA BA BED BED BED BED CL ENT HAL HAL HAL LIV W/D (24%) |
| Slim | 1bed+den | 308 | 6.7% | 61.0, 61.0, 61.0 | BA BED CL DEN ENT LIV W/D (54%); BA BA BED DEN ENT LIV W/D (46%) |
| Slim | studio | 261 | 5.7% | 40.7, 40.7, 40.7 | BA CL ENT LIV W/D (100%) |
| Corner | 2bed | 1822 | 42% | 92.2, 113.6, 135.3 | BA BA BED BED CL ENT LIV W/D (33%); BA BA BED BED ENT HAL LIV (32%); BA BA BED BED CL CL ENT LIV W/D (29%) |
| Corner | 1bed | 969 | 23% | 43.3, 88.6, 113.6 | BA BED ENT LIV (90%); BA BA BED CL CL ENT LIV W/D (8.9%); BA BA BED ENT LIV W/D (1.5%) |
| Corner | studio | 565 | 13% | 43.3, 43.3, 43.3 | BA CL ENT LIV W/D (100%) |
| Corner | 3bed | 487 | 11% | 132.0, 135.3, 135.3 | BA BA BED BED BED ENT HAL LIV W/D (83%); BA BA BED BED BED CL CL ENT HAL LIV W/D (17%) |
| Corner | penthouse | 400 | 9.3% | 262.8, 262.8, 262.8 | BA BA BED BED BED BED CL CL ENT HAL HAL HAL LIV W/D (52%); BA BA BED BED BED BED BED CL CL CL ENT HAL HAL HAL HAL LIV W/D (48%) |
| Corner | 1bed+den | 52 | 1.2% | 65.0, 65.0, 65.0 | BA BED CL DEN ENT LIV W/D (52%); BA BA BED DEN ENT LIV W/D (48%) |
| Pair | 2bed | 3071 | 36% | 78.8, 89.1, 109.5 | BA BA BED BED ENT HAL LIV (36%); BA BA BED BED ENT LIV W/D (35%); BA BA BED BED CL CL CL ENT LIV W/D (18%) |
| Pair | 1bed | 2641 | 31% | 40.7, 68.8, 89.6 | BA BED ENT LIV (87%); BA BA BED CL ENT LIV W/D (13%) |
| Pair | studio | 1037 | 12% | 40.7, 40.7, 40.7 | BA CL ENT LIV W/D (100%) |
| Pair | 3bed | 864 | 10% | 99.1, 100.0, 109.5 | BA BA BED BED BED CL ENT HAL LIV W/D (53%); BA BA BED BED BED ENT HAL LIV W/D (47%) |
| Pair | penthouse | 800 | 9.3% | 188.7, 218.2, 218.2 | BA BA BED BED BED BED CL CL CL ENT HAL HAL HAL LIV W/D (27%); BA BA BED BED BED BED CL CL CL DEN DIN ENT HAL HAL HAL HAL LIV W/D (26%); BA BA BED BED BED CL CL DEN DIN ENT HAL HAL HAL LIV W/D (24%) |
| Pair | 1bed+den | 202 | 2.3% | 61.0, 61.0, 61.0 | BA BA BED DEN ENT LIV W/D (57%); BA BED CL DEN ENT LIV W/D (43%) |
| Stepped | 2bed | 1838 | 30% | 76.9, 106.3, 153.0 | BA BA BED BED CL CL CL CL ENT LIV W/D (27%); BA BA BED BED CL CL ENT LIV W/D (24%); BA BA BED BED ENT LIV W/D (16%) |
| Stepped | 1bed | 1683 | 28% | 45.0, 74.2, 106.3 | BA BED ENT LIV W/D (47%); BA BED ENT LIV (39%); BA BA BED CL ENT LIV W/D (7.0%) |
| Stepped | studio | 1368 | 23% | 45.0, 46.7, 46.7 | BA CL ENT LIV W/D (100%) |
| Stepped | 3bed | 755 | 12% | 94.6, 120.1, 153.0 | BA BA BED BED BED CL CL ENT HAL LIV W/D (52%); BA BA BED BED BED CL ENT HAL LIV W/D (20%); BA BED BED BED ENT HAL LIV (11%) |
| Stepped | penthouse | 400 | 6.6% | 162.8, 162.8, 164.3 | BA BED BED BED BED ENT HAL HAL LIV (96%); BA BED BED BED DEN DIN ENT HAL HAL LIV (4.5%) |

### Rooms (all towers)

| Room | Count | Short side m | Long side m | Area m² (least, median, most) | Has a window | Wraps a notch | Lit windows share |
|---|---|---|---|---|---|---|---|
| LIV | 28612 | 3.0 to 6.6 | 6.0 to 13.5 | 20.3, 49.0, 84.9 | 100% | 28% | 65% |
| BED | 47952 | 2.8 to 6.5 | 3.3 to 10.1 | 9.8, 14.7, 63.6 | 100% | 45% | 34% |
| ENT | 28612 | 1.2 to 1.7 | 2.1 to 6.7 | 2.6, 3.8, 8.0 | 0% | 0% | 0% |
| BA | 44661 | 1.0 to 2.8 | 1.8 to 5.1 | 1.9, 4.3, 10.3 | 0% | 0% | 0% |
| W/D | 20038 | 0.9 to 2.2 | 1.5 to 2.8 | 1.9, 2.8, 5.4 | 0% | 0% | 0% |
| CL | 26110 | 1.0 to 2.6 | 1.8 to 6.3 | 1.9, 4.3, 16.3 | 0% | 0% | 0% |
| HAL | 12837 | 1.2 to 2.2 | 2.2 to 6.7 | 3.6, 3.8, 8.0 | 0% | 0% | 0% |
| DEN | 980 | 3.0 to 6.5 | 3.9 to 6.5 | 12.4, 12.8, 48.9 | 100% | 41% | 1.5% |
| DIN | 618 | 3.0 to 3.3 | 6.9 to 8.3 | 22.6, 25.1, 25.1 | 100% | 0% | 0.3% |

### Faults (counts over all plans)

| Fault | Point | Slim | Corner | Pair | Stepped | All |
|---|---|---|---|---|---|---|
| BA reached only through a bedroom or bathroom | 117 | 1047 | 86 | 356 | 604 | 2210 |
| BA under 1.5 m wide | 0 | 1277 | 168 | 3938 | 88 | 5471 |
| BA under 3 m² | 0 | 378 | 168 | 3752 | 118 | 4416 |
| BED reached only through a bedroom or bathroom | 65 | 893 | 0 | 0 | 534 | 1492 |
| BED with no closet beside it | 4013 | 6598 | 5398 | 10480 | 5871 | 32360 |
| CL reached only through a bedroom or bathroom | 1401 | 1402 | 400 | 2685 | 1450 | 7338 |
| HAL reached only through a bedroom or bathroom | 65 | 2 | 0 | 0 | 464 | 531 |
| LIV longer than 2.5 times its width | 1598 | 0 | 132 | 3152 | 800 | 5682 |
| LIV reached only through a bedroom or bathroom | 0 | 41 | 0 | 0 | 0 | 41 |
| W/D reached only through a bedroom or bathroom | 1211 | 2303 | 357 | 2434 | 1684 | 7989 |
| home whose entry does not meet the corridor | 0 | 0 | 17 | 0 | 0 | 17 |
| windows that hit no room (drawn as a shop) | 0 | 0 | 0 | 0 | 0 | 0 |
| homes in all | 5044 | 4614 | 4295 | 8615 | 6044 | 28612 |

### How the plans work now (`stimming-3nk2`)

1. **Walls start on the mullions.** The generator reads each face's mullions and cuts every glass room there. Nothing snaps afterwards. No two rooms overlap, on any floor.
2. **Corner great rooms.** Each corner home opens with a living room that wraps the corner, often 40 to 65 m². Where it reaches past the ring, the space it leaves becomes the entry and a powder room, or corridor.
3. **Open kitchens.** Every living room is open: its kitchen counter stands on its back wall, with an island when the room is deeper than 5.4 m. There is no kitchen room.
4. **Rules from real suites.** Nine real plans set the program: Central Plan C, Brookland B2, The Flats Plan B, Easton A1 and B1, Centro D1, G3, J1 and Z1, Clemande Studio 604, 1335 Howe C1 (Tom, 2026-12-17). Each home has one foyer at its front door, one laundry, one main bath and, with two bedrooms or more, one ensuite and a walk-in for the master. A bedroom is 10 to 15 m², up to 22 in a penthouse. A den is about 8 to 13 m².
5. **Circulation first.** Bedrooms flank the great room, so most open straight onto it. A bedroom that does not meet it opens onto a 1.2 m hall behind the bedrooms; the hall reaches the great room or the foyer. Where the band is deep, the bedroom keeps about 4 m and backs onto a closet or the ensuite, with a 1.2 m passage beside it to the hall. A penthouse enters from its lobby into the side hall, which turns the corner to the back bedrooms. `vanWalls` places every doorway; 91% of homes reach every room from the front door through the foyer, halls and great room only.
6. **Dense low, spacious high.** Four plan variants run from dense (about 6.5 homes a floor, studios and one-beds) to spacious (4 homes, two- and three-beds). A floor takes its variant by height, with some spread.
7. **Wall slots.** `vanWalls` lists every solid wall run of every room, less glass, doorways and the open side to a wing, with what it can hold: a 2.4 m kitchen run, a 2.2 m sofa, a 2.6 m bed with two side tables, a 1.2 m wardrobe. Each room gives its main pieces a run: the kitchen takes the run farthest from the glass, the media wall faces the sofa. Section 1b lists them. The room shader does not read them yet.
8. **Doorways lead somewhere real.** A doorway shows only where one room of the same home lies behind its whole span: the entry with the front door, a hall with doors on its far wall, a bath or a closet. Living rooms show none.
9. **A notched corner keeps its balcony in the notch.** The plan sheets draw a living room and its wing as one room.

Left as known faults:

1. **Penthouse master.** The back corner bedroom can reach 50 m²: its glass end and its hall side leave no side to cut an ensuite from.
2. **Shallow side bands** (slim, stepped): a home with no room for a bath takes the far end of its hall as the bath.
3. **Thin baths** on the slim and pair towers.
4. **Notched corners.** The main part of a living room that wraps a notch can be 3 m wide; the wing makes the room whole.
5. **9% of homes** have a room reached only through a bedroom, mostly closets and laundry behind a bedroom that sits off another.

## 1b. Wall slots

Every count here comes from `node tools/sonder-walls.mjs 40`. The plan sheet `sonder-floorplans-real.svg` draws each slot as a coloured line 0.2 m inside its wall, with its length.

Seeds 1 to 40 per tower kind, all four floor variants and the penthouse.

#### Wall runs by room

| Room | Rooms | Solid runs per room | Run length m (p10, median, p90) | Doorways per room |
|---|---|---|---|---|
| LIV | 6320 | 3.4 | 1.4, 3.1, 6.3 | 2.0 |
| DIN | 124 | 3.0 | 1.6, 3.2, 8.3 | 1.0 |
| BED | 10826 | 4.1 | 1.0, 2.4, 4.5 | 1.3 |
| DEN | 198 | 3.0 | 2.9, 3.3, 6.2 | 1.3 |
| BA | 9977 | 4.0 | 1.0, 1.7, 2.5 | 1.4 |
| CL | 5605 | 4.0 | 0.9, 1.9, 2.8 | 1.1 |
| W/D | 4486 | 4.0 | 0.9, 1.3, 2.5 | 1.0 |
| ENT | 6320 | 2.7 | 0.4, 1.0, 2.3 | 3.9 |
| HAL | 2906 | 3.5 | 0.6, 1.2, 3.3 | 3.4 |

#### Wall slots (the run each main piece takes)

| Room | Piece | Needs m | Rooms with it | Run length m (p10, median, p90) |
|---|---|---|---|---|
| LIV | kitchen | 2.4 | 100% | 2.8, 3.7, 6.5 |
| LIV | sofa | 2.2 | 87% | 3.0, 4.2, 6.3 |
| LIV | shelf | 1 | 67% | 1.6, 2.2, 3.7 |
| LIV | media | 1.8 | 20% | 3.3, 4.3, 5.0 |
| DIN | sideboard | 1.6 | 100% | 7.9, 7.9, 8.3 |
| DIN | shelf | 1 | 100% | 3.0, 3.2, 3.2 |
| BED | wardrobe | 1.2 | 100% | 2.5, 4.0, 4.6 |
| BED | bed | 2.6 | 100% | 3.3, 4.0, 5.0 |
| BED | dresser | 0.9 | 99% | 1.7, 2.1, 2.5 |
| BED | bed-small | 2 | 0% | 2.6, 2.6, 2.6 |
| DEN | sofa | 2.2 | 100% | 2.9, 3.3, 5.3 |
| DEN | desk | 1.2 | 100% | 3.9, 4.3, 6.2 |
| BA | vanity | 0.9 | 100% | 1.5, 2.0, 2.6 |
| BA | tub | 1.5 | 100% | 2.0, 2.2, 2.7 |
| BA | toilet | 0.7 | 100% | 1.2, 1.6, 1.9 |
| CL | rail | 0.9 | 100% | 2.0, 2.5, 3.7 |
| W/D | washer | 0.7 | 100% | 1.9, 2.5, 2.5 |
| ENT | coats | 0.9 | 100% | 1.3, 1.5, 2.5 |
| ENT | bench | 0.7 | 44% | 1.0, 1.5, 2.2 |
| HAL | console | 0.9 | 100% | 2.0, 3.1, 5.2 |

#### Circulation

Homes where every room is reached from the front door through the foyer, halls and the great room (baths, closets and laundry may open off a bedroom): 91% of 6320.

| Room | Reached badly |
|---|---|
| LIV | 1.3% |
| DIN | 0.0% |
| BED | 3.4% |
| DEN | 0.0% |
| BA | 2.8% |
| CL | 5.8% |
| W/D | 5.8% |
| ENT | 0.0% |
| HAL | 3.2% |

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
| bed (2) | 47952 | 2.8 to 9.9 | 2.7 to 6.4 | BED 100% |
| kitchen (3) | 0 |  |  |  |
| dining (4) | 618 | 2.8 to 3.0 | 6.8 to 8.2 | DIN 100% |
| study (5) | 980 | 2.8 to 6.3 | 3.8 to 6.4 | DEN 100% |

### Slot gates (share of rooms where the size and glass rules allow the slot)

| Gate | Point | Slim | Corner | Pair | Stepped | All |
|---|---|---|---|---|---|---|
| one side wall glass | 29% | 29% | 33% | 32% | 33% | 31% of 78162 |
| both side walls glass | 0% | 0% | 0% | 0% | 0% | 0% of 78162 |
| a doorway can show | 58% | 61% | 62% | 41% | 58% | 54% of 78162 |
| TV on a side wall | 100% | 100% | 100% | 100% | 100% | 100% of 28612 |
| armchair | 100% | 100% | 100% | 100% | 100% | 100% of 28612 |
| bookcase beside the sofa | 98% | 81% | 98% | 64% | 99% | 85% of 28612 |
| rare finds | 68% | 97% | 100% | 96% | 87% | 90% of 28612 |
| monitor wall or dust sheets | 68% | 78% | 100% | 96% | 87% | 87% of 28612 |
| back corner piece | 100% | 100% | 100% | 100% | 100% | 100% of 78162 |
| bedside piece | 19% | 71% | 44% | 14% | 45% | 36% of 47952 |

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
| Pendants (globe, drum, cluster, chandelier, cone, lantern, bulb) | Ceiling, 0.45 to 0.7 m drop, x random, z -0.62 depth | True 3D shape | 0.6 round |
| Arc lamp | Base in a corner, shade 0.85 m into the room at 1.85 m | True 3D shape | 0.44 round base; shade overhead |
| Tripod lamp | A corner, or beside the seats | True 3D shape | 0.72 round |
| Table lamp | A corner, or beside the seats; it brings its own round table | True 3D shape | 0.62 round |
| Desk lamp | On a study desk by a side wall | True 3D shape | none |
| Downlights, track, flush | Ceiling | True 3D shape | none |
| Cove, under-cabinet | Back wall | True 3D shape | none |
| Fairy lights, neon ring | Back wall | Painted on the wall | hidden by tall furniture |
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
