# Scramble crossing: one real junction from above: plan

Status: active · Bean: `stimming-kdwr`

## Context

Idea 380 "Scramble crossing" in `docs/toy-ideas.md`: all walk lights go green at once; crowds from four corners stream through each other.
Tom kept it on 2026-12-06 (`docs/toy-shortlist.md`, epic `stimming-p0bu`). It starts in Slate.
No built toy has a walking crowd. Traffic wave and Green wave are about cars.

Tom's choices (2026-12-06):
- An ambient piece to leave on the screen: the crowds float; the city, the lights and the shadows count as much as the people.
- A top-down view and an iso view.
- Stack: B, three.js on WebGL, first. C, a GPU crowd on WebGPU with a baked fallback, may follow.
- All eight junctions from the OpenStreetMap sheet, picked in the bar.
- "ook" to the design and the eight steps below.

My calls (Tom said ook; correct any of them):
- Id `scramble`, name "Scramble crossing". No Dutch name until Tom gives one.
- Building height from the OSM `height` or `building:levels` tag; else a seeded guess per city.
- Signal cycle: about 40 s for walkers, then about 20 s for cars. A 38 m diagonal at 1.3 m/s needs 30 s.
- About 300 to 800 walkers per green.
- No sound in the MVP. Each sound layer waits for Tom to name it.
- The Belgian four get scramble paint as a "what if".
- Time of day from `shared/daytime.js`; the toy opens at dusk once step 5 lands.
- Size L to XL. The eight baked sites stay well under 1 MB together.

## The eight junctions

Baked by `scramble/bake/bake.mjs` into `scramble/sites/<id>.json`. The toy never calls OSM.

| Id | Junction | City |
|---|---|---|
| `ginza` | Sukiyabashi crossing | Tokyo |
| `shibuya` | Shibuya crossing | Tokyo |
| `causeway` | Yee Wo Street | Hong Kong |
| `ximen` | Hanzhong Street and Chengdu Road | Taipei |
| `antwerp` | Frankrijklei and De Keyserlei | Antwerp |
| `brussels` | Flagey (De Brouckère is a pedestrian zone now: Tom, 2026-12-06, "Pick another junction") | Brussels |
| `ghent` | Zuid, the tram junction on Woodrow Wilsonplein (moved 120 m from the sheet's point, which lay beside the Zuid building) | Ghent |
| `liege` | Place Saint-Lambert | Liège |

A site file holds flat decimetre lists, x east and z south: roads with a width, road and walk areas, zebra centre lines, tram rails, and building rings with a height (0 is unknown).

## Rules that bind this work

- Toy work commits on `main` in the shared checkout through `tools/commit.sh`. `toys.json` and `CREDITS.md` go in as hunks.
- One visual change per step. Tom judges each step live before the next one starts.
- The Slate tile in `index.html` is a menu change: its own bean, Tom's yes.
- No edit in `shared/`.
- Never start a server or a browser. Check in the in-app pane on Tom's `localhost:8000`.

## Files

All under `scramble/`:

| File | Holds |
|---|---|
| `index.html`, `tsconfig.json` | Page with the 0.170 importmap word for word; tsconfig as `fakecash/tsconfig.json` |
| `bake/bake.mjs` | OSM to site file; the site list |
| `sites/<id>.json` | One baked junction |
| `src/main.ts`, `setup.ts`, `state.ts`, `loop.ts`, `qa.ts` | Boot, renderer, state, drawing, QA hooks (`?qa`) |
| `src/world.ts` | Scene, sun, sky fill, the hour, the shown site |
| `src/view.ts` | Cameras: Top (perspective, straight down) and Iso (parallel, 45 degrees) |
| `src/city/site.ts` | The site type and its loader |
| `src/city/build.ts` | Ground, roads, zebras, rails and buildings as merged meshes |
| `src/city/surface.ts` | The road surface; crossings stretched to the kerbs |
| `src/city/marks.ts` | Road markings: centre, lane and stop lines |
| `src/city/wet.ts`, `src/city/glints.ts` | Wet ground and lights mirrored in it |
| `src/crowd/junction.ts` | The central junction's crossings |
| `src/crowd/crowd.ts` | The walkers: steering, lanes, instanced bodies |
| `src/crowd/cycle.ts` | The signal cycle and its lights |
| `src/city/signals.ts` | Walk and car signal heads |
| `src/traffic/lanes.ts` | Car lanes: in, across, out |
| `src/traffic/cars.ts` | Cars: queues, the intelligent driver model, lamps |
| `src/ui/bar.ts` | Bar spec for `initPage` |

## Steps (Tom judges each one)

1. **Ginza stage.** Ground, roads, zebras, buildings, sun shadows from the afternoon sun, straight down, north up. No people. The lens spans the narrow side, so a phone shows the same junction.
2. **Iso view.** A View choice in the bar: Top and Iso.
3. **The crowd.** Walkers wait at the corners, cross on all zebras and the diagonals, and form lanes as they pass. A plain timer runs it until step 4: 18 s to gather, 40 s to walk.
3b. **Street life.** Walkers on the pavements all round, so the wide view is alive (Tom, 2026-12-06: "so zoomed out so we'd need pedestrians on the street -- and perhaps vehicles too").
4. **Signal cycle.** Walk lights and car lights. Walk 40 s, its last 6 s flashing; then all red 3 s, one road axis green 10 s and amber 3 s, all red 3 s, the other axis the same, all red 3 s (75 s in all; step 6 lengthened the car phases so queues clear and amber runners leave the junction). A tap on a corner sends a bigger crowd at the next green.
5. **Time of day.** An Hour setting on the shared clock (`daytime.js`), in Settings because the bar's one choice holds View; street lamps and lit windows; dusk by default.
6. **Cars.** Simple cars in the car phase: straight through on the drivers' kept side (left in Tokyo and Hong Kong, right in Taipei and Belgium), queues on red, and they wait while walkers are on the road.
7. **The other seven junctions.** One at a time, each judged; a Junction choice in Settings. Shibuya, Causeway Bay, Ximending, Keyserlei, Flagey, Zuid and Saint-Lambert are in; Keyserlei's zebras are placed by hand (Tom, 2026-12-06: "Place them by hand"); OSM leaves out zebras, so arm zebras fill them in (Tom, 2026-12-06: "Fill in arm zebras"). Saint-Lambert bakes OSM's zebra nodes to lines and takes hand zebras and a hand-patched junction box (Tom, 2026-12-06: "Yes, bake Liège"). All eight are in.
8. **Hardening.** The frame loop states (drifting at 30 fps, no sleep: Tom, 2026-12-06), reduced motion, phone sizes, the console.

Look pass (Tom, 2026-12-06: "this is not stylistically very strong sadly.."; he picked "B: Real night city" over a miniature-model look). Step 7 waits until this lands. One change at a time, each judged:
1. Ground: asphalt grain, paving, kerbs.
2. Lane markings.
3. Wet sheen that mirrors the lamps, signals and windows.
4. Haze and contact shadows. Done.
5. Facades and roof clutter. Done.

Refinements Tom queued after step 1 (2026-12-06: "for refinement later -- crossing textures etc -- can also zoom in closer"):
- Crossing texture: worn paint and asphalt, in place of flat bars.
- Zoom in closer. Done: wheel, pinch, keys and drag (Tom, 2026-12-06: "lets allow us to zoom").

Later, if Tom asks: C, the GPU crowd on three.js 0.186 WebGPU with a baked fallback.

## Known gaps

- Buildings mapped as OSM relations are missing. Big blocks can show as open ground.
- Rail viaducts and bridges are left out of the bake.
