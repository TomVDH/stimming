<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Montréal: Gare Centrale (`transit/src/montreal/`)

A place in Transit hub ([transit.md](transit.md)). Pick it in the Place tray, or open `?place=montreal`. It stands there while it is still grey (Tom, 2026-12-28: "add it to the tray").
Stage 3 of 10 runs: the whole block in grey, with the houses in their real shape, and trains on the tracks. The light train and the intercity train still run with stand-ins. It waits for Tom's look. Plan: bean `stimming-nymv`; grey block: `stimming-6suz`; buildings: `stimming-o6q4`; trains: `stimming-0nux`.

Tom, 2026-12-28: "wanna do gare centrale in mtl as well". On the block: "The whole hill". On the first view: "Over Saint-Antoine". On the map and height files: "Yes, download them". On the build: "Yes, build it grey". On the grey block: "Good, shape buildings, and add it to the tray". On the buildings: "Good, build trains".

What names a source, or is marked as measured, is a fact. The choices, the levels marked as guesses and all from "The first view" on are proposals, but for what "The grey block" says is built.

## Idea

The city goes down a hill, and the tracks stay level. At the top of the hill they lie under a boulevard, a hotel and the station hall. At the foot they come out of the hill on a viaduct over the street. The cut side of the block shows all of it in one line.

## The real place (facts, read 2026-12-28)

| Fact | Source |
|---|---|
| The hall opened on 14 July 1943. It lies on the ground floor, and the platforms lie under it | [Wikipedia (FR)](https://fr.wikipedia.org/wiki/Gare_centrale_de_Montr%C3%A9al) |
| The hall is long, low and has no columns. Floor of terrazzo, tapered fins of travertine on the side walls, brass rails, windows of frosted glass with bronze bars. Outside: grey-brown brick with grey limestone | [Canada's Historic Places](https://historicplaces.ca/en/rep-reg/place-lieu.aspx?id=16142) |
| Large reliefs on the hall's two end walls | the same; Wikipedia (EN, FR) |
| Over the tracks: the hotel of 21 floors (1958) and, farther north, the cross-shaped tower of 188 m (1962). To the south, a block of 12 floors (1967) stands over 18 tracks | Wikipedia (EN): [hotel](https://en.wikipedia.org/wiki/Queen_Elizabeth_Hotel), [tower](https://en.wikipedia.org/wiki/Place_Ville_Marie), [block](https://en.wikipedia.org/wiki/Place_Bonaventure) |
| Trains today: the REM, intercity trains, one commuter line, and one train a day to New York | [REM](https://rem.info/en/stations/gare-centrale); [Wikipedia (EN)](https://en.wikipedia.org/wiki/Montreal_Central_Station) |
| REM: light trains with no driver, of two or four cars, with an overhead wire of 1,500 V. Every 2.5 minutes in the rush, every 5 minutes else | [Wikipedia (EN)](https://en.wikipedia.org/wiki/R%C3%A9seau_express_m%C3%A9tropolitain) |
| The REM runs south since 31 July 2023, north through the mountain since 17 November 2025, and west since 18 May 2026 | the same |
| Intercity: 6 trains a day to Toronto and 4 on the line from Ottawa to Québec. The page does not say if that is each way. Three long-distance trains run some days of the week | [Wikipedia (EN)](https://en.wikipedia.org/wiki/Corridor_(Via_Rail)); Wikipedia (FR) |
| Commuter trains: only the line to Mont-Saint-Hilaire comes here. The one to Mascouche stopped on 9 January 2026 | [exo](https://exo.quebec/en/trip-planner/train/mont-saint-hilaire); [Wikipedia (EN)](https://en.wikipedia.org/wiki/Mascouche_line) |
| That line has 7 trains each way on working days. The number may be old | [Wikipedia (EN)](https://en.wikipedia.org/wiki/Mont-Saint-Hilaire_line) |
| Metro Bonaventure: orange line, two side platforms, 22.6 m deep | [Wikipedia (EN)](https://en.wikipedia.org/wiki/Bonaventure_station_(Montreal_Metro)) |
| The bus terminal in the tower of 205 m beside it is still open, with few lines: one of its three platforms is shut since August 2025 | [Wikipedia (EN)](https://en.wikipedia.org/wiki/Terminus_Centre-Ville) |
| Drivers do not turn right on red here | [SAAQ](https://saaq.gouv.qc.ca/en/road-safety/behaviours/turning-right-red-light/basics) |

### The starting points, checked

| Point | Result |
|---|---|
| Much of the station lies under buildings | True |
| Intercity trains, commuter trains and the REM use it | True. One commuter line is left, and there is also the train to New York |
| Bonaventure metro is close | True. Its platforms start about 25 m south-west of rue Mansfield, and its tunnel crosses under the tracks |

### Where the sources do not agree

- **Tracks.** Wikipedia (EN) has 18 tracks, Wikipedia (FR) has 14 in one place and 16 in another. The map has two for the REM, ten with a platform for the other trains (13 to 22), and one more with none (23). This plan uses the map.
- **Through or dead end.** Wikipedia (FR) says that tracks 13 to 16 run through. On the map they end north of the hotel, since the tunnel now belongs to the REM. So only the REM runs through.
- **Commuter lines.** The station's own page still lists three. The two others have stopped here.

## Measured (2026-12-28)

From the files below (Data). The map is good to about 5 m. The heights are from 2015, on a grid of 1 m.
The block's zero point is 45.4997 N, 73.5665 W. x runs up the hill to the north-west, along the tracks. z runs to the north-east. So the viewer at the front looks south-west, and the hill climbs to the right.

| Part | x | z |
|---|---|---|
| Boulevard René-Lévesque | 183 to 200 | whole width |
| Hotel, 21 floors, 70 m | 84 to 173 | -61 to 27 |
| Station hall, with a car park on its roof | -13 to 65 | -28 to 87 |
| Offices of 15 floors beside the hall | -18 to 65 | -67 to -28 |
| Rue De La Gauchetière, on a bridge over the tracks | -38 to -11 | whole width |
| Big concrete block, 12 floors, with a garden and a pool on its roof | -183 to -31 | -37 to 134 |
| Lower building over rue Saint-Antoine and the viaduct | -216 to -167 | -9 to 85 |
| Rue Saint-Antoine | -200 to -175 | whole width |
| Rue Saint-Jacques | -292 | whole width |
| Rue Mansfield | up to -292 | -82 to -66 |
| Boulevard Robert-Bourassa | whole length | about 110 to 175 |
| REM: one platform of 104 m between two tracks | -43 to 61 | tracks at 0 and 20 |
| REM sidings beside it | -160 to 205 and on | -17 and -6 |
| Platform of tracks 13 and 14 | -304 to 204 | 32 |
| Platforms of tracks 15 to 22 | up to 330 | 49 to 99 |
| Viaduct, open to the sky from | -216 | 5 to 47 |
| Metro tunnel, across | -55 to -67 | whole width |
| Cross-shaped tower, 188 m | 210 to 301 | 35 to 126 |
| Cathedral with its dome of 77 m | 34 to 154 | -157 to -89 |
| Tower of 205 m | -165 to -57 | -171 to -86 |

In the middle block below: 20 trees, 27 traffic lights on the map (one point can stand for one arm of a crossing), 29 crossings.

## Levels

Height 0 is rue Saint-Antoine beside the viaduct, 16.5 m over the sea.

| Level | Height | From |
|---|---|---|
| Roof of the hotel | +90 to +100 m | Measured |
| Roof of the offices beside the hall | +75 to +89 m | Measured |
| Roof of the big concrete block | +60 to +64 m, 49 to 53 m over rue De La Gauchetière | Measured |
| Car park on the station's roof | +30 m | Measured |
| Roof of the building over rue Saint-Antoine | +27 m | Measured |
| Boulevard René-Lévesque | +20 m | Measured |
| Rue De La Gauchetière | +11 m, level over the tracks | Measured |
| Station hall's floor | About +12 m | Guess, from the ground beside it |
| Ceiling over the tracks | +10.15 m | Guess: under the street, and over the tallest train |
| Rails | +5.3 m | Worked out: the viaduct leaves 4.05 m of room over rue Saint-Antoine. Its thickness of 0.9 m is a guess. The heights leave out the viaduct |
| Rue Saint-Antoine | 0. It falls 3 m from rue Mansfield to boulevard Robert-Bourassa | Measured |
| Rue Saint-Jacques | -3 m | Measured |
| Metro platforms | About -10 m | Worked out: 22.6 m under the street over them |

The hill falls 23 m over the block. Its steep part, beside the concrete block, has a slope of 6 to 8%.

## The choices of block

Commercial–Broadway is 236 x 208 m.

| Block | Size | Against Commercial–Broadway | Shows | Leaves out |
|---|---|---|---|---|
| A. The station | 265 x 190 m: x -60 to 205 | 1.0 times | The boulevard, the hotel, the hall, the REM platform, most of the other platforms | The hill's foot and the viaduct. No train comes out into the open |
| **B. The whole hill (Tom's choice, 2026-12-28)** | 480 x 190 m: x -275 to 205 | 1.9 times | Also the big concrete block with its roof garden, rue Saint-Antoine, and 60 m of open viaduct with its trains | The cross-shaped tower, the cathedral, the metro's platforms |
| C. The hill and the cross-shaped tower | 580 x 190 m: x -275 to 305 | 2.2 times | Also the tower of 188 m over the tracks | The cathedral, the metro's platforms |

All three have z -80 to 110. Cologne is 2.1 times and Rotterdam 2.0 times, so B is a size that already runs.
C can still follow after the grey block of B: the map script takes the longer block, and the tower is one more model.
A block with the cathedral, the tower of 205 m and part of the metro's platforms needs z -175, and is 2.8 times. Only the Drive is as big, and it is a trial.

### Edges of B

| Edge | Cuts |
|---|---|
| Front, z 110 | 5 m past track 22, in the soil beside the platforms. It takes 24 m off the concrete block. Two houses on the edge are left out. Boulevard Robert-Bourassa lies past this edge, but for a strip at the left end |
| Back, z -80 | The far side of rue Mansfield |
| Right, x 205 | Past the boulevard. It shows platforms and trains in section, under the street |
| Left, x -275 | The viaduct in the open, before rue Saint-Jacques. The tracks run on and fade |

## How the view gets to the tracks

The kit does it with `makeCut()` as it is, and no shared file changed for it.

- **From the front.** The room with the platforms opens at the cut face, about 370 m long. Tracks 22 to 13 lie in the first 85 m. The REM lies 90 m in, behind the others, so it hardly shows from here but on the viaduct.
- **From the back.** The hotel and the offices are back walls: they sink. The soil under rue Mansfield is `earth`: it sinks too. Then the REM platform lies about 30 m behind the edge, in full view.
- **The concrete block** is a front wall. When the view comes from the front, it sinks to its floor plan. From the other sides it stands with its garden.
- **The hall** keeps its floor. Its walls and its roof open to the front, so that people show inside, over the trains.
- **The metro** shows only as two tunnel mouths in the cut faces, about 15 m under the rails.

The better cut faces of `stimming-p9me` suit this block: its cut face is the longest of all places. This place takes them when Tom has approved them. It builds none of its own.

## The grey block (built 2026-12-28)

| Part | How |
|---|---|
| Hill | The city's heights on a grid of 8 x 11 m. Under the houses it is filled in evenly |
| Soil up to the tracks | It always stands. The metro's tunnel runs through it |
| Lid | All between the ceiling over the tracks and the street. Its cut face shows how the hill grows over the tracks |
| Strip behind the tracks | Soil that sinks to the level of the tracks when the view comes over rue Mansfield |
| Platforms | The map gives their ends, and the tracks give their sides |
| Houses | Outlines from the map, heights from the city's model. Their shape: see The buildings |
| What sinks to the front | The concrete block, the house over the viaduct, the hall's brick, ceiling and car park, the tower of 133 m on the edge |
| What sinks to the back | The hotel, the offices beside the hall |

A low rim shows where the concrete block stands when it has sunk.
The sun is turned, so that it lights the long side of the first view.

**Checked, 2026-12-28**, in the hidden browser pane: first view, all four sides, close views, heavy rain, night, 812 x 375, and a tall narrow window. No error but the missing favicon. Not checked: frame rate, a real phone, reduced motion.
`tests/montreal.test.mjs`: the map lies on the block, the levels lie in order, the hill has the measured heights, trains clear the lid and the platforms, the viaduct carries every track without ground, each stair of the hall lands on its platform, no tree of the roof garden stands in a room, and everybody stands on a floor.

**Known issues**

- From the front the concrete block is gone, so the first view shows a wide open pit in its place.
- From rue Mansfield the REM platform shows only in a low view.
- In rain, some ground at the foot of the hill stays dry in patches with straight edges.
- The house over the viaduct stands on two rows of guessed columns.
- The terrace beside rue Mansfield has a soft, uneven shape: the city's heights have walls and stairs there.
- The shadow of a train shows at the viaduct's edge a little before the train does.
- The commuter train has low doors, and its platforms here are high. The right coach has both, and is not built.
- No favicon: `tools/favicons.mjs` launches a browser, so Tom runs it.

## The buildings (built 2026-12-28)

Still grey. The city's height model gives the roofs, and photographs give the walls, by eye.

| Building | What it has | Guessed |
|---|---|---|
| Concrete block | Blind walls with wide ribs, five rows of office windows, the hotel's rooms round the roof, six towers for stairs and lifts, a garden with a pool and trees | The trees' places, the size of the windows |
| Hall, inside | One long room across the tracks: shops, a row of high window grids between slanted fins, end walls with a wide window and stepped reliefs, four stairs to the platforms | Its place and size, the stairs' places, the number of windows |
| Hall, outside | Brick with small windows under the car park | The doors |
| Hotel | Its foot, a slab, a wing and the higher middle, with 15 rows of windows over the foot | The windows' size |
| Offices | A wide foot, a slab with a ribbon of windows on each floor, the rooms on the roof | The number of rows |
| Tower | Two slabs that touch, ribbons of windows, fins at the corners | The number of rows |
| House over the viaduct | A dark band with fine ribs between two smooth ones | The columns |

`roof.ts` holds the plan of the roof garden, `fronts.ts` puts windows and ribs on an outline, and `FRONTS` in `dims.ts` holds every row of windows.
The reliefs in the hall are plain steps: the real ones have figures, which are an artist's work.
The hall's room opens on the side that faces the camera, so two of its walls always show. Its shops have no rooms, and no stair leads to tracks 19 to 22 yet.

Looked at only, nothing copied: [the concrete block](https://www.bing.com/images/search?q=Place+Bonaventure+Montr%C3%A9al+brutalist+exterior+rue+De+La+Gaucheti%C3%A8re), [the hall](https://www.bing.com/images/search?q=Montreal+Central+Station+concourse+waiting+hall+departures+board+ceiling+windows+VIA+Rail), [the hotel](https://www.bing.com/images/search?q=Fairmont+Queen+Elizabeth+hotel+Montreal+facade+Ren%C3%A9-L%C3%A9vesque+exterior), [the offices](https://www.bing.com/images/search?q=935+rue+De+La+Gaucheti%C3%A8re+Ouest+CN+headquarters+building+Montreal+Gare+Centrale+entrance), [the tower](https://www.bing.com/images/search?q=800+boulevard+Ren%C3%A9-L%C3%A9vesque+Ouest+Montr%C3%A9al+tour+Terminal+Tower+building), [the roof garden](https://www.bing.com/images/search?q=Hotel+Bonaventure+Montreal+rooftop+garden+aerial+view+pool).

## The trains (built 2026-12-28)

`trains.ts` holds the timetable, and `scene/trains.ts` puts the shared models on it. One train at a time on each track. Trains keep right. The seconds are guesses.

| Tracks | Train | Every |
|---|---|---|
| The two of the REM | Light trains of two or four cars, in turn. They run through, at 35 km/h as on the map, and stand about 30 s | About 3 minutes each way by day, less often at night |
| 13, 15, 16, 18 | Intercity trains: a locomotive and five coaches. They come up from the viaduct, stand about 3.5 minutes, and go back down | A few minutes: much more often than the real ones |
| 20, 22 | Commuter trains, in the same way. They stand about 2 minutes | The same |
| Metro, below | Nine cars pass each way and do not stop | About 2 minutes |

Tracks 14, 17, 19 and 21 stay empty.
16 to 22 share one track of the viaduct, so only one of their trains moves at a time.
The locomotive stands at the lower end, so the cab car leads the way up.

**Stand-ins.** Tom's yes to the two new models is his "Good, build trains" (2026-12-28). The Vehicles chat builds them. Until they stand, the driverless metro of Vancouver runs for the light train, the commuter train for the intercity train, and the subway train for the metro on rubber tyres. All wear their own colours.

The map draws a switch as a corner of up to 17 degrees. `rounded()` in `dims.ts` makes it a bend, and the rails lie under it.
The wire over the light trains hangs 4.5 m over the rails: from portals on the viaduct, and as a stiff rail under the ceiling. All of that is a guess but for the voltage.
Rails lie on sleepers, one for each 62 cm.

The tests run the timetable for forty minutes: no train jumps, touches another one or cuts a platform, doors open only at a platform, and no post stands in the way.

## The first view

| View | Shows |
|---|---|
| **1. Over rue Saint-Antoine, from the east (Tom's choice, 2026-12-28)** | The viaduct with its trains in front, the cut hill climbing to the right, the hall and the hotel at the top |
| 2. Over rue Mansfield, from the west | The REM platform in front, the hall behind it, the hill falling to the right. The viaduct lies far off |

Both are one drag apart.

## What moves

How long each train stands is a guess.

| What | How |
|---|---|
| REM | On both sides of its platform, every 2.5 to 5 minutes each way. It is what moves most |
| Intercity trains | They stand long at tracks 13 to 19. One comes or goes now and then |
| Commuter train | At tracks 20 to 22, on working days, most of all in the rush |
| Train to New York | One a day |
| Metro | Through its tunnel, under all |
| Buses, cars, bicycles | On the real streets. They keep right |
| People | In the hall, down to the platforms, on the pavements |

The real hours are too quiet for a toy, but for the REM. So the other trains need a shorter timetable, or real hours as at Waterfront. That is a choice for the trains stage.

## Vehicles

| Ready in `shared/vehicles/` | Use |
|---|---|
| Cars, vans, pickups, bicycles | As they are |
| `commuter`: a diesel locomotive and two-floor coaches | The commuter train. The coach type of this line is not confirmed |
| `coach`, `rapid`: North American buses | `rapid` has no poles. `coach` is a trolleybus: it needs a kind with no poles |
| `subway` | A stand-in for the metro. The real one runs on rubber tyres |

| Missing | Size | Work |
|---|---|---|
| REM train: two cars, white, grey and green, no driver, a wire | About 19 m a car, 3 doors a side ([a fan wiki](https://metro-trains-database.fandom.com/wiki/Alstom_Metropolis_Saint-Laurent_(REM)), read in a search result only). Width and height not found | Medium. First one needed |
| Intercity train: a diesel locomotive and five coaches, the last with a cab. Grey, black and yellow | [25.9 m a coach, 3.2 m wide, 4.27 m high](https://corpo.viarail.ca/en/projects-infrastructure/train-fleet/corridor-fleet) | Medium |
| City bus with no poles | 12.2 m | Small |
| Commuter colours | | Small: paint |
| Metro of nine cars on rubber tyres | [152 m, 2.51 m wide, 3.71 m high](https://en.wikipedia.org/wiki/MPM-10) | Medium. Only a glimpse shows, so it can wait |
| Train to New York: a diesel locomotive and silver coaches | Not measured | Medium. It can wait |

Each one needs its own bean, Tom's yes, and goes to the Vehicles chat. No operator or maker names, numbers or logos.

## Ready and new

| Ready | Where |
|---|---|
| Block, light, rain, day, people, trees, lamps, cut | `shared/diorama/` |
| Streets on a hill, with cars and people on the slope | The Drive: `transit/src/drive/`, `bake/drive.py` |
| Ways, junctions, crossings, wires | `transit/src/ways.ts`, `junctions.ts`, `crossings.ts`, `lines.ts` |
| North American traffic lights | `transit/src/scene/heads.ts`. The kind that Montréal uses is not confirmed |
| Picture base | `HUB` in `shared/fx-presets.js`: this place has its row there |

| New | Size |
|---|---|
| Station hall, inside and outside | Large |
| Concrete block with its roof garden | Large |
| Hotel, offices, the building over rue Saint-Antoine | Medium |
| Platform room with its columns, stairs and lamps | Medium |
| Viaduct | Medium |

## Stages

Each stage is one look by Tom, and the next one waits for his word.

1. **Grey.** The hill, the streets, the tracks, the platforms and all houses as plain blocks at true size. The walls sink, so that the tracks show.
2. **Buildings.** The hall inside and outside, the concrete block, the hotel. Still grey.
3. **Trains.** The REM first, then the intercity train, then the commuter train.
4. **Streets.** Kerbs, lanes, crossings, traffic lights, the bus stops.
5. **Vehicles.** Buses, then cars and bicycles.
6. **People.** Hall, stairs, platforms, pavements.
7. **Materials.** Brick, limestone, concrete, travertine, terrazzo.
8. **Green.** The roof garden and the street trees.
9. **Lamps.** The platforms first: they are dark by day too.
10. **Rain and dusk.** With the slow day.

## Weight and speed

Guesses until the grey block stands.

- **Download.** The places' code is about 2.0 MB in all before gzip. This one adds 200 to 350 KB, so the toy stays just under the recommended 2.5 MB. Only the chosen place loads. No picture and no model file.
- **Triangles.** The aim is 1.2 million at most. Commercial–Broadway has 1.5 million.
- **Lamps by day.** The platform room is dark at noon, so its lamps always burn. No other place has a dark room of this size.

## Data to fetch

Tom, 2026-12-28: "Yes, download them". The files lie in `eastvan/bake/raw/montreal/`, not in git.

| What | File | Source | Size | Licence |
|---|---|---|---|---|
| Tracks, platforms, streets, houses, trees, crossings: 5,728 objects | `osm/all.json` | OpenStreetMap, Overpass API | 2.7 MB | ODbL 1.0 |
| Heights of roofs and ground, 1 m grid, 2015 | `mns/ville-marie.zip` | [City of Montréal](https://donnees.montreal.ca/dataset/modele-numerique-de-surface-mns) | 74.4 MB | CC BY 4.0 |
| Heights of the bare ground, 2015 | `mnt/ville-marie.zip` | [City of Montréal](https://donnees.montreal.ca/dataset/modele-numerique-de-terrain-mnt) | 33.9 MB | CC BY 4.0 |

The height files use the grid MTM zone 8 (NAD83 CSRS). The hotel's edges on the map and in the heights agree within about 5 m.
The map and the roof heights stand in `CREDITS.md`.

The city also has 3D houses with pictures, in parts of 50 MB to 4.8 GB. Not needed: the heights and photographs serve.

## Risks

- **Puddles on the hill.** The kit's mirror lies in one plane, so on the steep part they mirror only the sky. The Drive has the same limit (`stimming-8d97`). The level foot of the hill can have the true mirror.
- **The big concrete block** hides the hill from the front until it sinks. If that looks bare, it stays half open. Tom judges it on the grey block.
- **The low room.** It is about 5 m high and 130 m deep. How far a low view sees into it shows only in the grey block.

## Not confirmed

- The rails' true height, the hall's floor and the height of the platforms.
- The hall's length, width and height in metres. The sizes above are those of the building.
- Whether the REM platform has glass doors at its edge. [One photograph](https://commons.wikimedia.org/wiki/File:Montr%C3%A9al_Central_Station_REM_platform.jpg) of 2023 (Ed7789, CC BY-SA 3.0) is found but not looked at.
- Coaches and locomotive of the commuter line.
- The traffic lights' shape.
- Looked at: [the air picture](https://www.bing.com/maps?cp=45.4990~-73.5655&lvl=18&style=a) of the concrete block, the viaduct and the hall's roof. Photographs of the hall and the houses: see The buildings. None of the platforms yet.

## Questions for Tom, one at a time

1. **Which block?** Answered: B, the whole hill (Tom, 2026-12-28).
2. **Which first view?** Answered: over rue Saint-Antoine (Tom, 2026-12-28).
3. **The three files, about 110 MB?** Answered: yes, and they are here (Tom, 2026-12-28).
4. **New trains in real colours, with no names?** Yes, the REM first.
5. **Build it grey?** Answered: "Yes, build it grey" (Tom, 2026-12-28).
6. **In the Place tray?** Answered: yes (Tom, 2026-12-28).
