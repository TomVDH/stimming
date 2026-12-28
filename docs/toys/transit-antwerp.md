<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Antwerp: Centraal station and its square (`transit/src/antwerp/`)

A place in Transit hub ([transit.md](transit.md)), next to the others. Pick it in the Place tray, or open `?place=antwerp`. It stands there while it is still grey (Tom, 2026-12-27: "Keep them there").

## Idea

A block of 440 by 110 m at true size and true to the map: Koningin Astridplein with its tram loop, the domed stone station, and the whole iron train hall behind it. Tracks lie on three levels: six on a deck, four one floor down, and four at the bottom. An opening through the middle lets daylight fall to the lowest ones. The west face cuts through two tram stations, Astrid and Diamant. The south face shows the lower tracks under the hall's iron front.
The station has its full shape: the stone fronts, the dome, the hall under it with its stair and clock, and the iron of the train hall. The square has its roads, crossings, tram platforms and green, and the houses on its east side have their fronts. All of it is still grey. Trains run on all three levels, in their real colours and with no names. The stages and the sources stand in bean `stimming-w1f9`.

## Rules

- What comes from the map comes from `bake/antwerp.py`. Never move a street, a track, a stair or a house by hand.
- Every other level lives in `dims.ts`, in metres, with its test. A height with no source is marked as a guess there.
- No operator, shop or maker names, numbers or logos. Colours follow the real Belgian ones.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-27: "Yes, Centraal first": this block comes before Opera and Rooseveltplein. The square is "As it is today". The hall is "The whole hall". The first view is "Over the square". The vehicles get "Yes, real colours", with no names.
Tom, 2026-12-27: "Yes, build it grey". "Good, build the dome". Tom, 2026-12-28: "Good, build trains". "Good, build streets". "Good, add trams". "Good, add buses". "Good, add cars". "Good, add cyclists".

## Controls

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block. A low view looks into the tram stations |
| Keys | Arrows turn and tilt, + and − zoom, Home goes back |
| Wheel, pinch | Zooms in at the pointer, or out to the whole block |

The Settings and the Dev rows are those of every place (`transit/src/bar.ts`).

## What is measured, and what is a guess

| Part | From |
|---|---|
| Dome, towers, roofs, the train hall's arch and its round-topped glass walls, houses, trees of the zoo | The height model, 1 m grid, flown from 2013 to 2015 |
| The deck: rails 4.7 m and platforms 5.5 m over the street | The height model, south of the hall |
| Tracks, platforms, tram loop, tunnels, stairs, the opening, the shops, shelters, street trees | OpenStreetMap |
| Lower tracks 7 m and 18 m under the street, the lowest tram platform 20 m | Wikipedia (EN and NL) |
| Kerbs, crossings, the two fields of squares, racks, the stone box on the green | The air picture of Flanders, winter 2025, looked at and read by hand to half a metre |
| The half floors at 3.5 and 12.5 m, the heights of the two tram stations and all of their stairs, the garage | Guesses |

A platform's edge keeps 1.6 m from its track: the map is good to about half a metre, and a train would cut the edge.

## The station

The outline and the roofs come from the map and the height model. What stands on the walls follows photographs on Wikimedia Commons, looked at and not copied: the floors, the windows, the arches and the ironwork.

| Part | Shape |
|---|---|
| Fronts | An arcade, two floors of windows, dormers in a steep roof. At the square a glass wall stands between two towers with eight sides; to the west and the east a tall gate |
| Dome | Four curved faces with ribs, over a square. A half-round window of 18 m in a pale ring stands in each side, over five lights |
| Hall under the dome | A square with four arms and round ceilings. A wide stair leads up to the tracks. It shows through the gates and the windows |
| Wall at the heads of the tracks | A door between columns, rows of windows, the clock, and a side house on each side. A glass fan fills the arch over it |
| Train hall | A great arch every 12 m and a light one between, two long lattice beams, a clear roof with a raised crown, and glass walls with round tops |
| Opening between the tracks | Brick walls with a tall window every 6 m on both lower floors. Four lifts stand beside it |

Statues, coats of arms and names are left out, or stand as plain shapes.

## The square and the streets

A road lies 12 cm under the pavements, and a tram platform 16 cm over them. The map has only the middle of each road. The bake joins them to one outline from kerb to kerb, with round corners where two meet.

| Part | Shape |
|---|---|
| Tram street | Two lanes for cars, two tram platforms with shelters, a small island, a red cycle path behind the north kerb |
| Paint | Six crossings, two fields of white squares that stay free, broken lines between two lanes |
| Green | Grass in stone edges, hedges, a low stone box of unknown use, and two glass houses over stairs: to the trams, and to the bicycles |
| Before the station | Two great lanterns on red stone, 15 m high, the wide steps to the bicycles between glass rails, racks, and bollards along the bend |
| Trees | Round ones on the green. Those along the houses are cut to columns |
| East side, from the north | A white office, two rows of old fronts, a white hotel, a house with a domed tower, a long one with two gables, and five wide arches beside the zoo's gate |

The hotel and the three houses beside it follow photographs on Wikimedia Commons, looked at and not copied. The old fronts to the north are plain ones. No house has a name or a sign. The mosaics and the statues are left out.
Under the street, Astrid has a hall between its two pairs of platforms. Stairs lead from the green to the trams from west to east, then by the hall to the two platforms below. Diamant has two halls on columns, a stair from the pavement, and stairs to both platforms.

## Trains

Trains keep left. Ten tracks have a dead end: a train runs in from the south, stands at the buffers for about a minute, and goes back the way it came. Its white lamps then change ends. The four lowest tracks run through to the north. Tracks 21 and 22 go north and share one tunnel, and 23 and 24 come out of the other. A train waits at the platform, or in the dark, until its tunnel is empty. Two tracks cross between 22 and 23, 15 to 80 m north of the place where the four tracks become two. No train uses them.

| Tracks | Trains |
|---|---|
| 1 to 6, on the deck | Belgian local trains of three cars, and intercity trains: a locomotive with four coaches |
| 11 to 14, one floor down | The same, and on track 11 the white high-speed train to Cologne, which starts here |
| 21 to 24, at the bottom | The red and the blue high-speed trains, intercity and local trains |

A train on the deck runs at up to 36 km/h, and one at the bottom at up to 50. The doors open on the platform's side. The south face cuts through the long trains, so they show their seats.
Fewer trains run at night (`busy.ts`). Which train uses which track, and all the seconds, are guesses.
The tracks of the map have their corners cut twice. Tracks 1 and 2, and 5 and 6, lie 0.3 m farther apart than on the map: there the trains would touch.

## Trams

The shared Flemish tram, 32 m long, with no name and no number. It has doors on the right only: Wikipedia (NL) says that the network takes trams for one direction. So each stop has its platform on the right.

| Line | Way |
|---|---|
| Street, to the east and to the west | Through the tram street, with a stop at each of the two platforms |
| Loop | From the east, round the green, a rest of about 75 s at the stop on its east side, and back to the east |
| Tunnel to the north, tunnel to the south | One over the other, with a stop at Astrid and at Diamant |
| Tunnel to the east and to the west | Under the tram street, with a stop at Astrid |

At Astrid the way to the south lies on top, and at Diamant the way to the north (Wikipedia NL). So the two tunnels change places. Here they do it side by side in 90 m under the station's front; the real place is not known.
How often they come, and all the seconds, are guesses. Fewer come at night (`busy.ts`).

## Buses

The shared Flemish city bus and bendy bus, with no name and no number. The streets, the stops and the lane for buses only are the map's.

| Way | Stop |
|---|---|
| From the east through the tram street | On the north side, where most regional lines stop |
| From the west by the lane for buses and trams, then behind the trams' platform | On that lane, beside the green |
| From the west round the green | At the bend before the station |
| Pelikaanstraat, to the north | Beside the west gate of the station |
| Pelikaanstraat, to the south | Its stop lies past the block |

Which bus takes which way after its stop, how often they come and how long they stand are guesses. They drive at 30 km/h at most.

## Cars, and who goes first

Up to 22 of the shared cars drive in the streets, of seven kinds. A quarter goes each way through the tram street. Others go round the green, down the ramp to the car park, into the narrow street beside the white office, or along the station. The map says which street has one direction. How many cars there are, and where each one goes, are guesses. The real crossing has traffic lights; here it has none yet.
Where two ways cross or join, one asks for that part before it comes there, and keeps it until its rear is out (`passes.ts`). It gets the part when nobody on another way holds it, and when nobody stands where it comes out. Who asks first is looked at first. Trams, buses and cars count alike, and two on one lane follow each other. The parts are found from the ways themselves, so a new way needs no list.

## Cyclists

Up to 20 ride on the shared bicycle, as dark figures. The paths, and the parts of the square where one may ride, are the map's.

| Way | Goes |
|---|---|
| Tram street, to the west | On the red path behind the north kerb |
| Tram street, to the east | Beside the lane for buses, over the two mouths of the road round the green |
| Along the station, both ways | On the red path under the edge of the deck, past the west gate and over the square |
| Bicycle park, in and out | Over the square and down the wide steps. There one walks beside the bicycle |

Cyclists ask for a crossing as all others do (`passes.ts`). On the paths they follow each other, and those in the road do not look for them.
About 130 bicycles stand in the racks. Those for hire are red, with no name. The map has the racks for hire, and the air picture the ones along the houses. How many ride, and where each one goes, are guesses.

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with no lamps. The ceilings under the street give light of their own, or all of it would be black.
The small ironwork and the window frames are the kit's `wire` parts: they cast no shadow, which saves half of their cost.
Every side of the block is a clean cut. The houses and the zoo's trees at the back sink when the view comes from behind them.
The distance field knows the dome as a pile of flat boxes, and the vault's metal strips as thin ones. The clear parts of the hall are the kit's `pane` and cast no shadow. The kit needed no change.
The sun comes from the north-west, so that it lights the first view. The real one never lights the station's front in the afternoon.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The place opens in the running day, at 16:08. The trains and all in the streets run until Slow TV sleeps. A hidden page stops |
| Reduced motion | A drag turns with no ease and no throw, and all trains, trams, buses, cars and cyclists stand |
| Measured | 2026-12-27, with the whole station: about 151,000 triangles stand in the place, and a frame draws 698,000 in all its passes. While the view turned at 1000 by 750 points, half of the frames came within 17.5 ms and 95% within 34 ms, on a Mac that was very busy. 2026-12-28, with the trains, a free run of 5 s at 1424 by 982 pixels: 47 frames a second in the first view and 41 inside the train hall, half of them within 16.9 and 24.8 ms. A frame draws about 1.8 million triangles in all its passes, in 70 calls. With the streets, 6 s at 1387 by 1009 pixels in the first view: 69 frames a second, half of them within 9.3 ms and 95% within 32.5 ms, with 1.65 million triangles in 69 calls. With the trams, 6 s at 1480 by 945 pixels: 105 frames a second in the first view and 108 in the train hall, 95% within 17 ms, with 2.2 and 2.3 million triangles in 87 calls. With the buses, one run of 6 s at 1384 by 884 pixels: 50 frames a second, half of them within 8.5 ms and 95% within 84 ms, with 2.5 million triangles in 94 calls. Another program used seven cores of the Mac at that time, so this one says little. With the cars, 6 s at the same size: 36 frames a second in the first view and 41 in the train hall, half of them within 25 ms, with 2.5 million triangles in 217 calls. The Mac was as busy then. With the cyclists no frame is measured yet: 2.6 million triangles in 192 calls. The runs had other loads on the Mac, so they do not compare. A phone is not checked |

## State and storage

| Key | Holds |
|---|---|
| `stimming.antwerp.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: tracks, platforms, tunnels, stairs, streets, square, trees | Data | ODbL 1.0 | `CREDITS.md` |
| Digitaal Vlaanderen: base map (GRB) and height model II | Data | Modellicentie voor gratis hergebruik v1.0 | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/antwerp.test.mjs`: the block has its planned size, the levels lie in order, and the published depths hold. Each track reaches the south face, two run on to the north, and each lies in its room with space for a train. Trains clear the platforms and each other. No opening cuts a track. Rooms that are not joined do not cut each other. Each flight lands on two floors. Each door opens over its own platform. The trams run on the road, and nothing that stands is in it. Each crossing goes from pavement to pavement. Each stair of the tram stations lies in open rooms, clear of the trams. Each tram stops with a platform on its right. The cyclists keep to the pavement and the paths, clear of trees, racks and stairwells. In half an hour no two trams, buses, cars or cyclists touch, nobody is stuck, and each way comes round. Buses and cars keep to the road, and a bus stops with its doors at a pole. The two tunnels change places with room for two trams. The crossing in the tunnel joins both tracks with no kink. In two hours no train jumps or touches another, and no tunnel holds two.

## Known issues

- The rooms behind the windows are solid. Only the hall under the dome and its arms are open.
- The stair in the hall is one straight flight. The real one parts to both sides at the top.
- The two flights from the street floor up to the deck are guesses. The map has only their ends.
- Astrid has one hall and one way down from the street. The real one has more of both.
- The houses are plain at the back. Only the sides at a street have windows.
- No lamp posts, traffic lights or wires stand on the streets yet.
- No wire hangs over the tracks yet, so the pantographs of the trains and trams touch nothing.
- Nobody is in a train, a tram, a bus or a car, not even a driver. Only the cyclists have people.
- The cars add about 120 draw calls: each kind has its own parts.
- Nobody waits for people yet, and no tram or bus shows a line.
- The coaches that stop on the west side of the green are missing.
- The locomotive of an intercity train arrives in front and pushes on the way out. The real ones have a driver's cab at the other end.
- The concert hall on the east side is cut off behind its front.
- The low roofs beside the hall are simple.
- Between the arches the clear roof looks dark, because the place stands in the dark.

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-w1f9`; grey block: `stimming-gzf0`; dome and hall: `stimming-bsfa`; trains: `stimming-33bo`; streets: `stimming-myio`; trams: `stimming-fl9f`; buses: `stimming-ey2f`; cars: `stimming-scaj`; cyclists: `stimming-uyov` |
| Plans | In the bean |
| Version | None |
