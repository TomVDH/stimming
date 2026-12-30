# Brussels: the north end of Brussels-Midi

A place in Transit hub. `../brussels.ts` bundles it to `transit/dist/brussels.js`, and `../main.ts` loads that when the place is chosen.
Run `npm run dev` from the repo root, then open <http://localhost:8000/transit/?place=brussels>.

| Module | Holds |
|---|---|
| `map.ts` | The place on the map. `../../bake/brussels.py` writes it; do not edit it by hand |
| `city.ts` | The city behind the block on the map. The same script writes it |
| `dims.ts` | Every level, the metro station's room, the stairs, the columns (pure, tested) |
| `tracks.ts` | The train tracks as ways through the switches (pure, tested) |
| `trains.ts` | The timetable of the 19 tracks, the metro and the trams below, and who may use the switches (pure, tested) |
| `streets.ts` | The ways of the cars over the map's streets (pure, tested) |
| `junctions.ts` | The junctions, which ways cross there, and who may drive through (pure, tested) |
| `drive.ts` | How all drive: they follow, stop, and ask for a junction (pure) |
| `traffic.ts` | The cars, the buses and the trams together (pure, tested) |
| `buses.ts` | The ways of the buses, their stops and their drivers (pure, tested) |
| `cars.ts` | The cars' drivers, and the cars in the bays (pure, tested) |
| `trams.ts` | The trams in the street: their ways, stops and drivers (pure, tested) |
| `floors.ts` | Where people can walk, the stairs, and the ways over all floors (pure, tested) |
| `zebras.ts` | The crossings, and how long people and drivers wait there (pure, tested) |
| `lamps.ts` | Where the lamps stand and the strips hang (pure, tested) |
| `wires.ts` | Where the masts stand, and how high the wires hang (pure, tested) |
| `signs.ts` | Where each sign hangs or stands, and what it shows (pure, tested) |
| `tramwires.ts` | Where the trams' poles stand, and how high their wire hangs (pure, tested) |
| `trees.ts` | How tall and wide each tree is, and how each kind looks (pure, tested) |
| `busy.ts` | How many people and vehicles there are at each hour (pure, tested) |
| `people.ts` | Where people board, come in and go out (pure, tested) |
| `scene/world.ts` | Scene, camera, sun |
| `scene/grey.ts` | The colours, the cutaway and the parts: `shared/diorama/` with this place's sizes |
| `scene/ground.ts` | Soil, streets, kerbs, lane lines |
| `scene/buildings.ts` | The station's house, the hotel, the tower and the houses, with their materials |
| `market.ts` | The Sunday market: where the stalls stand, and its people (pure, tested) |
| `scene/market.ts` | The stalls and what they sell, and the switch |
| `scene/city.ts` | The city behind: its ground, houses and trees |
| `scene/lamps.ts` | The posts, the strips and the lit panes of the tower |
| `scene/wires.ts` | The red masts, the platform masts and all wires over the trains |
| `scene/signs.ts` | The boards, the screens and the road signs, drawn by `../scene/boards.ts` |
| `scene/tramwires.ts` | The poles, the arms and the wires of the trams |
| `scene/trees.ts` | The street trees, from the shared trees |
| `scene/front.ts` | Boxes and panes on one side of a building |
| `scene/viaduct.ts` | The deck, the brick face and the doors on the square, the covered street, tracks, platforms, roofs, the tram stop and its tunnel mouth |
| `scene/metro.ts` | The ticket hall and the two levels under it |
| `scene/trains.ts` | The trains, the metro, and all trams, where the timetable or the traffic has them |
| `scene/cars.ts` | The shared cars where the traffic has them, and the parked ones |
| `scene/buses.ts` | The shared buses where the traffic has them |
| `scene/crossings.ts` | The white bars of the crossings |
| `scene/people.ts` | The people's cards, and those who ride |
| `scene/light.ts` | All of the light, and the shared vehicles |
| `hour.ts` | The hour that the page opens with |
| `time.ts` | The day, the weather and the frame loop |
| `view.ts`, `film.ts`, `setup.ts`, `ui/bar.ts` | Camera, looks, page, bar and Dev rows |

`../lines.ts`, `../shapes.ts`, `../ways.ts` and `../sight.ts` hold lines, shapes at an angle, ways for road vehicles and what a driver sees. They know no place, so another one can use them.
`python3 -I transit/bake/brussels.py` needs the raw files in `eastvan/bake/raw/midi/`, which are not in git.
Tests: `tests/brussels.test.mjs`, `tests/brussels-streets.test.mjs` (the streets), `tests/brussels-people.test.mjs` (the people), `tests/brussels-lamps.test.mjs` (the lamps), `tests/brussels-trees.test.mjs` (the trees), `tests/brussels-wires.test.mjs` (the masts and wires), `tests/brussels-signs.test.mjs` (the signs), `tests/brussels-city.test.mjs` (the city behind) and `tests/brussels-market.test.mjs` (the market).
