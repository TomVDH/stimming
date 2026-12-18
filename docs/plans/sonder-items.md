# Sonder: what stands indoors and on balconies

Status: draft, for Tom's look · Bean: `stimming-qp1w` · Plan: `docs/plans/sonder-release.md`

Two lists make every item. They never meet, so a room cannot pick a balcony item today.

| List | Where | Drawn by | Used for |
|---|---|---|---|
| Indoor sets | `SETS` in `shared/megacity/near/sets.js` (rows 0 to 71) | The room shader, per pixel | Everything seen through glass |
| Balcony props | `PROPS`, `KINDS`, `NOOK` in `shared/megacity/vancouver.js` | Merged meshes per tower | Everything on a balcony or roof terrace |

See each item: `sonder/sheet.html` draws them all with Sonder's own code, to mark keep, redo or cut. One group shows at a time. A click puts an item in the large view, with its marks and note.

## Tags

Rule for the next edit: a prop carries one tag, `indoor`, `balcony` or `both`. A room picks `indoor` and `both`. A balcony picks `balcony` and `both`.

| Item | Today | Tag |
|---|---|---|
| Plants, tree, herbs, planters | Both lists | both |
| Chairs, lounge, bike | Both lists | both |
| Hanging lights | Balcony | both (fairy lights also run indoors, fixture 16) |
| Laundry, grill, bins | Balcony | balcony |
| Parasol, surfboard or skis, egg | Balcony | balcony (skis could be both) |
| Sofa, bed, desk, kitchen, shelves, TV, lamps, books | Indoor | indoor |
| Rare finds (33), unicorn, disco ball | Indoor | indoor |
| Street level sets 65 to 71 (lobby, office, shops) | Indoor | indoor |

## What spawns indoors

By room use, from `layRoom` in `shared/megacity/near/layout.js`. Each room is furnished once, and each piece claims its space:

| Room | Items |
|---|---|
| Living | Sofa on a side wall, armchair by the glass, low table, books, optional bookcase |
| TV room | Screen on a wall, sofa facing it; narrow rooms put the screen on the back wall |
| Kitchen | Counter and cupboards, fridge, island in a deep room |
| Bedroom | Bed, stand with a lamp |
| Dining | Table and four chairs |
| Study and computer desk | Desk, lit screens, tower with RGB light, chair, books |
| Every room | Two slots: one by the window, one in the back corner. 8 window things, 8 corner things, 8 table tops, 8 by a wall |
| By the glass | Small things on the sill: plants, books and mug, bottle and glasses, candles, lamp, radio, photos, bear, fish bowl, paper star |
| Stays lit | Grow shelf, aquarium, lava lamp, moon lamp |

## Doubtful, for Tom to decide

1. **Bike indoors.** A bike stands by the back wall in some living rooms. Fine for a small flat; also a balcony prop.
2. **Ball pit, giraffe, server rack.** Rare finds (one room in 40 picks one of 33). They read as jokes, not homes. Keep as the rare layer, or cut. Cardboard boxes also stand in ordinary window and corner slots; fine for a new move-in.
3. **Neon ring and RGB strip.** The neon ring is a wall fixture in about one room in ten. The RGB strip belongs to the computer desk. Both read as a games room.
4. **Unicorn in diamond.** One room in 800. Keep as the egg it is.
5. **Fairy lights inside and outside.** The same item on both sides of the glass can look doubled at a corner room.
6. **Grill on a nook.** `NOOK` includes `grill`, `bins` and `bike`. A corner nook is small; a grill next to a bin reads odd.

I did not remove any of these.

## Balcony problems seen in the code

- **No fixed places.** Props sit at `u = -w/2 + (i + 0.5) * w / n` plus a random shift of up to 0.15 m. Two wide props can touch. Plan item: places by the glass, by the rail, corner, hanging; one item each, at real size.
- **Corners overlap.** A wrapped corner has a nook balcony (`face < 0`) and a balcony on each neighbouring face. All three place props in the same corner. Plan item: one face owns the corner.
- **Parasol.** `PROPS.parasol` draws the folded form as a 16-sided spike. Plan item: a slim furled cloth with folds, a tie, a pole and a base.

## Next

These edits change `shared/megacity/vancouver.js`, which other toys use. They need their own bean and Tom's yes first.
