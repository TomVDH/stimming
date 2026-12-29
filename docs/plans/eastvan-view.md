# East Van: the View stop (lane to downtown)

Status: done 2026-12-27, all ten steps; approved by Tom 2026-12-24 · Bean: `stimming-fyt4`

This page is the plan as approved. What was built, and where it differs: `docs/toys/eastvan.md`. The main differences: a Blender scene (`eastvan/blender/`, `data/alley.bin.gz`) took the place of `view.js` and `view.bin`, which stay as the first blockout; the renderer is WebGPU, with WebGL2 behind it; the scene has up to 380,000 triangles, not 300,000; Tom added cars, junk and cross streets with traffic. The wet film of the shared Wet ground is not in, because it has no WebGPU half.

## Context

Tom, 2026-12-24: "I want a continuation of east van alley -- its an osm height map etc view from between a lane looking at vancouver downtown".

Tom's answers the same day:

| Question | Answer |
|---|---|
| Home | A new stop in `eastvan/`. No new toy folder (rule 14 holds). |
| Look | Believable light: real masses and terrain under the shared sky, haze, clouds and time of day. |
| Viewpoint | A real alley near the Drive (Tom, later the same day: "we want a alleyway near the Drive -- and we want proper geography of vanvoucer represented with the mountains"). It replaces the archetype lane. |
| Verb | Hour and weather. A still view, slow-TV calm. No pokes. |

Result: stop 6 of the East Van walk. The camera stands in a back lane and looks west, down the hill, at the downtown towers, with the North Shore mountains to their right, where they truly stand. The shared shader collection carries the light, the air and the weather.

## Shape

- **Own place, own picture.** The View does not go through `eastvan/lens.js` (ink line, Toy-town grade). It is a lazy module with its own scene and render path, as the Corner is (`goCorner()` in `eastvan/index.html`).
- **Fixed eye.** 1.7 m above the alley between Venables and Adanac, 190 m east of the Drive. A wide lens (26 mm) holds downtown and the mountains. A small drag looks round. Lens and point of view are Dev rows under `?dev`.
- **Four depth layers.**

| Layer | Distance | Source | Build |
|---|---|---|---|
| Alley | 0 to 730 m | Real line, slope and houses; the rest archetype | Garages, fences, poles, wires, bins from the part builders in `eastvan/lot.js` (`box`, `cyl`, `blob`, `beam`) and `eastvan/modules/lane.js`, with lit materials |
| Roofs and flats | 80 m to 3 km | OSM footprints | Instanced boxes with code-made roofs; trees as blobs; the rail yards and False Creek |
| Downtown | 3 to 7 km | OSM footprints and heights | Extruded rings; `height`, else `building:levels` x 3.2 m, else a default by type |
| Mountains and inlet | 7 to 30 km | Height map | One terrain mesh; the sea at height 0 |

- **Bake-time cull.** The eye is fixed, so the bake keeps only what the eye can see. Rings are simplified (1.5 m) and stored as int16. Target: `eastvan/data/view.bin` at 700 KB or less, loaded only when the stop opens.
- **Shared modules only** (AGENTS.md, Paramount). The toy writes no shader copy.

| Need | Shared module |
|---|---|
| Hour, sun, moon, lamps | `shared/daytime.js` (driver) |
| Storm, fog, wind | `shared/conditions.ts` `makeConditions()` (driver) |
| One set of signals each frame | `shared/system-skyweather.ts` `makeSkyWeather()` |
| Sky, aerial perspective, city glow | `shared/atmosphere-tsl.ts`, `shared/atmosphere-gl.ts` |
| Clouds | `shared/clouddeck-tsl.ts`, `shared/clouddeck.ts` |
| Rain, snow | `shared/precipfield-tsl.ts`, `shared/precipfield.js` |
| Fog banks over the inlet | `shared/fogvolume-tsl.ts`, `shared/fogvolume.js` |
| Wet lane | `shared/wetground.ts` (WebGL2 only today) |
| Output: film, lens, grade | Film's stage, `shared/lens-fx.ts`, `shared/grade.js` |
| Dev sheet | `systemRows()` and `shared/devrows.js`: one group per module |

## Open with Tom (each is decided at its step, not before)

1. **Renderer.** Proposal: the View takes its own canvas through `shared/backend.ts` (WebGPU first, WebGL2 fallback). The walk's `WebGLRenderer` sleeps while the View is open.
2. **Height map source.** Proposal: Copernicus GLO-30 (free with credit), two 1 degree tiles, baked to a 16 bit grid. Other choice: NRCan elevation (Open Government Licence, Canada).
3. **Lit windows at dusk on data buildings.** No shared module covers this for footprint buildings. Check `shared/megacity/` first. If it falls short: a proposal for a shared module with a card, its own bean, Tom's yes, and a note to the Shader bench chat (`stimming-sluc`).
4. **Far life** (SkyTrain, seaplane, ship lamps). Not in this plan. Only on Tom's word.

## Steps

One visible change per step. Tom judges each in motion before the next starts.

1. **Bean and plan.** A `feature` bean, "East Van: the View stop". Worktree `.worktrees/<bean-id>`, branch `feature/<bean-id>`, made with `--no-track`. This plan goes to `docs/plans/eastvan-view.md` with a status line. A note to the Shader bench chat (`stimming-sluc`) lists the modules above.
2. **Data ask.** List each download for Tom's yes: file, source, size, licence.
   - OSM buildings, water and coastline through the Overpass API, for the view cone from Commercial Drive west to Stanley Park. ODbL 1.0.
   - The height map (open point 2).
   - Raw inputs stay in `eastvan/bake/raw/` (git-ignored). Each gets a row in `eastvan/CREDITS.md`.
3. **Bake.** `eastvan/bake/view.mjs` writes `eastvan/data/view.bin`: towers, roofs, terrain grid, waterline, with the bake-time cull. A node test reads it back.
4. **Blockout.** Grey masses under a plain sky: lane boxes, roofs, towers, terrain. Tom judges the frame: lane heading, eye height, lens. Open point 1 is decided here.
5. **Light.** Sky and weather system with Daytime and the atmosphere. The Hour control. Tom judges noon, dusk and night.
6. **Weather.** Cloud deck, fog over the inlet, rain. The Weather control.
7. **Night city.** Window lights, street lamps, city glow. Needs open point 3.
8. **Lane dressing.** Materials, wires, the wet lane in rain.
9. **Join the walk.** Stop 6, "View", key 6, in `eastvan/index.html`. The ODbL and height map credits on the page. Dev rows for every module and for the camera.
10. **Finish.** `docs/toys/eastvan.md`, `docs/plans/eastvan.md`, `eastvan/CREDITS.md`. Reduced motion: still clouds, no rain motion, the hour snaps. Idle: the loop sleeps 60 s after the last input.

## Files

| File | Change |
|---|---|
| `eastvan/view.js` (new) | The View: load, scene, layers, update |
| `eastvan/modules/view.js` (new) | The stop: `ID`, `STOP`, `load()` as the other modules |
| `eastvan/bake/view.mjs` (new) | The bake |
| `eastvan/data/view.bin` (new) | The baked data |
| `eastvan/index.html` | Stop 6, the Hour and Weather controls, credits |
| `eastvan/tests/` | Bake and framing tests |
| `eastvan/CREDITS.md`, `docs/toys/eastvan.md`, `docs/plans/eastvan.md` | Kept true |
| `shared/` | No change in this plan. Any need is its own bean with Tom's yes. |

## Budget

| | |
|---|---|
| View data | 700 KB or less, lazy |
| East Van first load | 3 MB, unchanged |
| Draw calls | 150 |
| Triangles | 300k |
| Frame rate | 60 fps goal, 30 fps floor |

## Read before the build

`docs/standards/code.md`, `docs/standards/shared-fx.md`, `docs/reference/shader-bench.md`, `docs/build/weather.md`, `shared/AGENTS.md` (Files), the Shader bench cards and Wiring tabs of each module above, and the matching `threejs-*` and `webgpu-threejs-tsl` skills.

## Verification

- `npm run check` and the node tests: the bake reads back, counts and bounds hold, the towers stand inside the frame at 1280 and 375 px.
- In the in-app pane, on Tom's one URL: `http://localhost:8000/eastvan/?at=6`, then `?dev&at=6`. No own server, no Playwright.
- Each step: Tom looks at it live. Frame time is read in the free loop with his stored settings.
- `?gl` and `?gpu` both draw the same picture.
- Reduced motion and the 60 s idle sleep are checked by hand.
- Commits go through `tools/commit.sh`, with the bean file.
