# Dépanneur: one shift in the snow

Status: done (signed off by Tom, 2026-12-28; the crew was not built) · Bean: `stimming-sayr`

Design approved by Tom, 2026-12-19: "Approve with figures".

## Intent

Tom, 2026-12-19: "new stimming potential s - tier -- this is a nightly scene of a depanneur". On the snow shift: "Go with the snow shift".

A Montréal corner store at night, in falling snow. It is the only bright thing on the block.
The hand clears the snow and the snow comes back. The night moves on without the hand: people come for beer, beer sales stop at 11 pm, the crew clears the street.

## What Tom approved

- The shift starts at 9 pm. It snows all night.
- A drag shovels the walk. Snow piles up where you push it, then slowly fills back in.
- People come for beer. The door opens, light and warm air spill out, and they leave footprints. They take the path you cleared.
- At 11 pm the beer fridge goes dark and the sign goes off.
- The snow-clearing crew comes through with flashing lights. Then snow falls on a clean street.
- A slider moves the hour. The sign carries an invented name.
- It starts in the Lab. Tom sets the tier.

## The camera

Tom picked the corner, 2026-12-19: "just focs on corner". The door cuts a street corner, with glass on both streets. The camera stands one floor up across the crossing. It sways, leans after the cursor and zooms with the wheel (Tom, 2026-12-19). Six more views stand beside it: `depanneur/src/shots.ts`. This replaces the balcony below.

The pitch said "across the street". From eye height there, the walk fills 3% of the frame: too thin to shovel.
From one floor up, on a balcony 14 m away at 6 m high, it fills 10%. With the snowbank and the near street, the snow you can shovel fills about a third.
So you look down from the balcony across the street. The camera does not move.

## The shot

| Part | Design |
|---|---|
| Building | Two storeys of dark brick, a flat roof with a cornice, two dim windows upstairs. The shop fills the ground floor. |
| Sign | A lit band around the corner: DÉPANNEUR MARIDAT on Villeneuve, BIÈRE & VIN above the door, TABAGERIE GARDAVOUX on the side street. |
| Windows | Posters cover part of the glass, lit from behind. Light comes out in coloured patches on the snow. Tom supplied the posters and asked for the logos and selectable slots on 2026-12-21. |
| Inside | White tubes, shelves, a counter, a beer fridge at the back. |
| Door | Recessed, left of the windows. One step up from the walk. |
| Neighbour | A dark house with an outside iron staircase that catches the snow. |
| Street | The walk, a snowbank at the curb, about 5 m of road. One street lamp. |
| Phone, portrait | The frame keeps the door, one window and the sign. |

References: night photos by Lucie Bazzo, <https://dailyhive.com/montreal/montreal-depanneurs-photos>. They guide the light only; nothing is copied.

## The night

A left-alone shift takes about 8 minutes, inside Slow TV's 10. One real second is about 26 seconds of the night.

| Hour | What happens |
|---|---|
| 21:00 | Snow falls. A customer comes now and then. |
| 22:30 | More people come before beer sales stop. |
| 23:00 | The beer fridge goes dark. The sign goes off. The tubes go off in rows. The street lamp is the light now. |
| 23:45 | The crew: a small sidewalk plough, then a snow blower that fills a truck beside it. Walk, bank and road are clear behind them. |
| 00:00 | Snow falls on the clean street. |
| 00:30 | A heavy gust hides the shop. When it passes it is 21:00 and the sign is on. |

Beer sales in Québec groceries and dépanneurs run from 7:00 to 23:00 (RACJ form 1042).

The slider moves the lights and the people to that hour. The snow on the ground stays as you left it.

## The snow

- The ground is a height grid: 20 by 20 m in 5 cm cells. It runs on the CPU, in one pure module with its own test.
- **Shovel:** a drag pushes a blade. The blade scrapes to the asphalt, carries a limited load and spills the rest to both sides in lumps. Letting go throws the load: a quick hand throws farther. The volume stays the same.
- **Look:** feathered edges, Worley clumps, a subtle sheen (Tom, 2026-12-19).
- **Pile:** a side that is too steep slides until it holds.
- **Feet:** a step presses the snow down. People pick the lowest snow between the edge of the frame and the door.
- **Fall:** a cleared walk is white again in about 2 minutes.
- Arrow keys push the blade for a keyboard user.

## Light

- The windows are the key light. Their light carries the poster colours onto the snow.
- The open door adds a hard wedge of light and a puff of warm air. People throw long shadows through it.
- Shared bounce light carries the glow from the snow back up onto the brick.
- The crew's amber beacons sweep under 3 times a second. Reduced motion holds them steady.

## Controls

- Drag: shovel.
- Bar: the Hour slider.
- Settings: the shared rows only. Dev (`?dev`) shows the rows of every shared module the toy uses.

## Approaches

| Approach | Trade-off | Pick |
|---|---|---|
| three.js 0.186.1 WebGPU, WebGL2 fallback | Shared bounce light runs here, and light on snow is the picture. Walking figures need a WebGPU port. | Yes (Tom, by "Go with the snow shift") |
| three.js 0.170 WebGL | Shared snow and figures work today. No shared bounce light: the glow on snow and brick would be faked. | No |
| Raw WebGL2 environment | Lightest. People, vehicles and a room behind glass are hard to draw. | No |

## Shared work

| Part | State | Need |
|---|---|---|
| Bounce light, `screenlight-tsl.ts` | On `main` | None. Its frame cost here is not measured; step 1 measures it. |
| Falling snow, `precipfield-tsl.ts` | On `main` | None. In use. |
| Noise, `volnoise-tsl.ts`; wind, `weather.js` | On `main` | None. In use. |
| Walking figures, `figures.ts` | GLSL only | A port, `figures-tsl.ts`, with its own bean, worktree and PR. Tom, 2026-12-19: yes ("Approve with figures"). |
| Slow TV, film, Dev rows | On `main` | None |

Until the port lands, people are plain grey shapes.

## Order

Tom judges each step live before the next.
Tom, 2026-12-19: "we're gonna focus on the snow effects and weather before we block out any of the other buildigns and assets in the scene". Tom moved step 6 forward on 2026-12-20. Steps 4, 5, 7 and 8 wait until the snow and the weather are right.

1. Blockout: building, street, camera, window light on still snow.
2. The shovel: push, pile, slide, fill.
3. Falling snow.
4. The shopfront: sign, posters, inside, staircase.
5. The door and the people.
6. The hour: the slider, the 11 pm close.
7. The crew and the loop.
8. The Lab tile, icon and intro (a menu change: its own yes).

## Not in this toy

- No score, goal or text on the stage.
- No camera drag, pets or other weather.
- No sound until Tom names each layer.
- No downloaded model, texture or font. Target under 2.5 MB; the S tier limit of 10 MB is not a goal.

## It fails if

- It reads as Frietkot in snow: one lit box in an empty place. The street must feel lived in.
- Shovelling feels like erasing. The snow must have weight and go somewhere.
- The night needs the hand. Left alone, it must still be worth watching.

## Left to the builder

Lens, exact sizes, snowfall rate, blade width, figure count, quality steps, poster drawings. Each has a Dev row where Tom may want to tune it.

# Build plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax. One task is one step of Order above; Tom judges each one live before the next. Commit after his verdict: `tools/commit.sh -m "Dépanneur: what changed (stimming-sayr)" -- <paths>`.

**Goal:** a Lab toy at `depanneur/` that plays the night above.
**Architecture:** TypeScript on three.js 0.186.1 WebGPU with the WebGL2 fallback. Three pure modules (snow grid, shift clock, path) run on the CPU and carry the tests. The renderer reads them.
**Spec:** the design above.

## Global constraints

- Importmap: ramen's block, word for word. No other library. No edit in `shared/` from this toy's branch.
- Code comments: `.claude/rules/adjudant-code.md`. No em dashes. The shop name is fictional. The window ads may use the logos in Tom's sheets.
- Units are metres. x is right, y is up, z comes toward the camera. The shop front stands at z = 0.
- `src/measures.ts` is the one source for sizes. No module repeats a number from it.
- 30 fps or better at 1280 x 800, Standard. `npm run check` gives 0 errors. Clean console.

## Review focus

1. A fast drag skips metres between two events: the cut has no gaps (task 2).
2. A drag at the edge of the grid or against the wall: no snow is lost, nothing is NaN (task 2).
3. The slider goes back and forth over 23:45: the crew clears once per pass, never in reverse (tasks 6, 7).
4. The tab is hidden for an hour: the night resumes where it stopped (task 6).
5. No clear path to the door: people wade through the lowest snow, and never stop (task 5).

## Files

| File | Holds |
|---|---|
| `index.html`, `tsconfig.json` | The page shell, from `ramen/` |
| `src/main.ts` | Boot and wiring |
| `src/measures.ts` | Every size, the camera, the snow grid's place |
| `src/color.ts` | `ok(L, C, h)` |
| `src/view.ts` | Renderer, camera fit, frame loop, bounce light |
| `src/scene/street.ts` | Building, neighbours, staircase, road, street lamp, sky |
| `src/scene/shop.ts` | Front, glass, room, sign, shop lights |
| `src/snow/grid.ts` | Pure: the height grid |
| `src/snow/surface.ts` | The mesh that reads the grid |
| `src/snow/look.ts` | The snow's material |
| `src/snow/shovel.ts` | The blade |
| `src/snow/flakes.ts`, `weather.ts` | Falling snow on `precipfield-tsl.ts`; the storm and the refill |
| `src/input.ts` | Pointer and arrow keys to blade strokes |
| `src/night/shift.ts` | Pure: the clock and what is on at each hour |
| `src/people/path.ts`, `people.ts` | Pure path; the walkers and the door |
| `src/crew/crew.ts` | Plough, blower, truck, beacons |
| `src/ui/bar.ts` | Bar spec, Dev rows |
| `tests/depanneur-{snow,shift,path}.test.mjs` | Node tests |

## Tasks

### Task 1: blockout

**Produces:** `createView(canvas): Promise<View>` with `scene`, `camera`, `onFrame(fn)`, `start()`, `light(mode: 'off' | 'gtao' | 'ssgi')`; `createStreet(): Group`; `createShop(): { group, set(on: { sign, fridge, rows: [boolean, boolean, boolean] }) }`; `createSnow(seed): Snow` with `h: Float32Array`, `nx`, `nz`; `createSurface(snow): { mesh, upload() }`.

- [x] Page, config, `toys.json` entry (nulls for unknowns), toy doc from the template
- [x] The set in plain boxes at true size; window, sign and street lamp light on still snow
- [x] Bounce light on (WebGPU only: it leaves grain on WebGL2)
- [x] Frame time at 1280 x 800 with SSGI: in the toy doc
- [x] Portrait keeps the whole sign, the door and the windows
- [x] Tom judges the shot: the corner

### Task 2: the shovel

**Produces, in `grid.ts`:** `fall(s, metres)`, `push(s, x0, z0, x1, z1, width): number` (volume moved), `settle(s, passes)`, `stamp(s, x, z, yaw)`, `heightAt(s, x, z)`, `volume(s)`. The constants stand in `grid.ts`.

- [x] Tests first: `fall` adds metres times area; `push` keeps `volume` to 1e-4 of the total and leaves `PACKED` or less under the blade; a 3 m stroke in one call leaves no cell above `PACKED` on its centre line; a stroke into the wall and off the edge keeps `volume` and gives no NaN; after `settle` no slope is over `REPOSE`; `stamp` lowers the snow and never under `PACKED`
- [x] `push` walks the stroke in steps of one cell; each step lifts the cells under the blade and lays them ahead, with a share to both sides
- [x] `input.ts`: a drag that starts on snow pushes; arrow keys push from the last place
- [x] The grid uploads only when it changed
- [ ] Tom judges the feel

### Task 3: falling snow

- [x] `PF_KINDS` snow in the window light, the sign light and the street lamp; `fall()` runs at the rate that whitens a cleared walk in 120 s
- [x] Reduced motion: the flakes stand still and the ground still fills
- [ ] Tom judges

### Task 4: the shopfront

- [ ] Sign, posters, tubes, shelves, counter, fridge, staircase, cornice, brick, drawn in code
- [x] The windows project the poster colours: one beam per pane (`src/light.ts`)
- [ ] Tom judges

### Task 5: the door and the people

**Produces:** `findPath(s, from, to): [number, number][]`, cost = length x (1 + 12 x depth in metres).

- [ ] Tests first: with one cleared lane the path stays in it; with none it still arrives; it never leaves the grid
- [ ] Door, light wedge, warm air; walkers stamp the snow left and right
- [ ] Grey shapes first, then `figures-tsl.ts` when it is on `main`
- [ ] Tom judges

### Task 6: the hour

**Produces:** `createShift(): { hour, step(dt), set(hour) }`; `stateAt(hour): { sign, fridge, rows, busy, crew }`.

- [ ] Tests first: 480 s plays 21:00 to 00:30; at 22.99 the sign is on, at 23.01 the sign and the fridge are off; `set` never fires the crew's clearing; a step of one hour counts as 0.1 s at most
- [ ] The Hour slider; Slow TV owns idle
- [ ] Tom judges

### Task 7: the crew and the loop

- [ ] Sidewalk plough, blower, truck; they clear the grid as they pass; beacons under 3 Hz, steady with reduced motion and in Slow TV calm
- [ ] The gust that hides the cut back to 21:00
- [ ] Tom judges

### Task 8: the Lab tile

- [ ] Icon, tile, emblem, intro: its own bean and Tom's yes
