<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Montréal: Berri-UQAM (`transit/src/berri/`)

A trial place in Transit hub ([transit.md](transit.md)). It opens at `?place=berri` only: the Place tray leaves it out until Tom says so.
Stage 1 of 12 stands: the whole block in plain grey. Nothing moves yet. It waits for Tom's look. Plan: bean `stimming-1abk`; grey block: `stimming-fhi7`.

Tom, 2026-12-28, in the Transit hub chat: "is there a better transit / tram / STM metro etc heavy intersection we could model -- palais des arts?" That chat proposed Berri-UQAM. On the block: "A, station and square". On the first view: "Over Saint-Denis". On the build: "Yes, build it grey".

What names a source, or is marked as measured, is a fact. The blocks, the levels marked as guesses and all from "How the view gets down" on are proposals, but for what "The grey block" says is built.

## Idea

Three metro lines meet under one street corner, each at its own depth. The top two cross in one big room in the shape of a cross, and its roof is two street bridges. The third lies in a deep tunnel one street away. The ground opens, and all three show with their trains.

## The real place (facts, read 2026-12-28)

| Fact | Source |
|---|---|
| The busiest station: 9,272,709 people came in during 2024, and 9,085,131 in 2025. Changes from line to line are not in these numbers | [Wikipedia (EN)](https://en.wikipedia.org/wiki/Berri%E2%80%93UQAM_station); [metrodemontreal.com](https://metrodemontreal.com/en/berri-en/) |
| Green and orange lines opened on 14 October 1966. The yellow line opened in April 1967: the 28th in one source, the 1st in the other | the same two |
| The main part is an open-cut room in the shape of a cross under rue Berri and boulevard De Maisonneuve. Its roof is two crossing concrete bridges that carry the streets, on the station's columns | [metrodemontreal.com](https://metrodemontreal.com/en/berri-en/) |
| The yellow line lies in its own tunnels to the west, under rue Saint-Denis | the same; [Wikipedia (EN)](https://en.wikipedia.org/wiki/Yellow_Line_(Montreal_Metro)) |
| Each line has two tracks between two side platforms: six tracks, six platforms | Wikipedia (EN); [platform diagram](https://metrodemontreal.com/wp-content/uploads/berr-platform-diagram-en.png) |
| A platform is 152.4 m long and 3.8 m wide or more | [Wikipedia (EN)](https://en.wikipedia.org/wiki/Montreal_Metro) |
| Ticket hall: gates on all four sides, stairs at its four corners, a ceiling of white plates in squares, a round black granite bench in the middle | metrodemontreal.com |
| Four corridors lead out of the hall. Two still have windows down to the tracks | the same |
| The room rises to its full height over the two ends of the green line. A large stained-glass picture (1969) hangs over the tracks at the east end | the same; Wikipedia (EN) |
| Walls: round glass tiles in greys, with smooth concrete high up. Yellow line: tile patterns in white, yellow, orange, brown and black | metrodemontreal.com |
| 28 escalators, 5 lifts for the public, 625 steps, 31,269 m² of floors | The operator's numbers, quoted in [a forum](https://forum.agoramtl.com/t/station-berri-uqam/2576) |
| Lifts to the yellow line: work goes on until December 2028 | metrodemontreal.com; [STM](https://stm.info/fr/infos/etat-du-service/travaux/berri-uqam) (read in a search result only) |
| Rush hour: a train every 3 to 4 minutes on green, 2 to 4 on orange, 3 to 5 on yellow | [Wikipedia (EN)](https://en.wikipedia.org/wiki/Montreal_Metro) |
| No tram runs in Montréal | The six pages that the Transit hub chat read name none |

### The way in and out

| Door | Where |
|---|---|
| 1500, rue Berri | In the university building on the corner |
| 505, rue Sainte-Catherine Est | A glass house of its own in the square, of 1999 |
| 850, boulevard De Maisonneuve Est | In the shopping centre past rue Saint-Hubert |
| 1470, rue Saint-Denis | In the university's music building, with a lift |
| 475, boulevard De Maisonneuve Est | In the big library, with a lift |
| 1621, rue Berri | In the old bus terminal. Closed for now |

Addresses: [STM](https://www.stm.info/en/info/networks/metro/berri-uqam).

### Above the station

| Thing | Fact | Source |
|---|---|---|
| Square, place Émilie-Gamelin | Flat in the south, a grass slope about one storey high in the middle, red gravel in the north. A sculpture of steel, concrete and granite with falling water: 17 m high, 32 m wide | [Wikipedia (FR)](https://fr.wikipedia.org/wiki/Place_%C3%89milie-Gamelin) |
| Library, 2005 | 5 floors, clad in level strips of glass on copper | [Wikipedia (EN)](https://en.wikipedia.org/wiki/Grande_Biblioth%C3%A8que) |
| University building | It keeps the tower and a wall of an old church | [Wikipedia (EN)](https://en.wikipedia.org/wiki/Universit%C3%A9_du_Qu%C3%A9bec_%C3%A0_Montr%C3%A9al) |
| Old bus terminal, 1951 | Empty since 2011. The city plans homes on the site, and the building is to go | [Wikipedia (FR)](https://fr.wikipedia.org/wiki/Gare_d%27autocars_de_Montr%C3%A9al) |
| Bus terminal of today, 2011 | 15 platforms, 200 m north of the station, on the ground floor of a building. Nearly 300 buses a day in 2011 | the same; [Wikipedia (EN)](https://en.wikipedia.org/wiki/Gare_d%27autocars_de_Montr%C3%A9al) |

### The starting points, checked

| Point | Result |
|---|---|
| Green 16.8 m, orange 10.7 m, yellow 27.4 m deep | The same three numbers stand in Wikipedia (EN) and on metrodemontreal.com. One may have them from the other. The operator gives 28 m for the deepest platform, which agrees |
| Order from the street down: hall, orange, green, yellow | True. Two texts, and the layers on OpenStreetMap (-2, -3, -4), agree |
| Yellow lies a block away | True: 117 m from the orange line, middle to middle (measured). But the west end of the green platforms lies right over it (worked out) |
| The bus terminal lies beside it | Not quite. The one beside it is empty. Today's stands 200 m north |

## Measured (2026-12-28)

From OpenStreetMap, and from the city's height model of 2015. The map is good to about 5 m.
The streets make an almost perfect right angle, so the block needs no compromise. Zero is 45.51515 N, 73.56117 W, by the corner of rue Berri and boulevard De Maisonneuve.
x runs along rue Berri to the river, south-east. z runs to the south-west, to the viewer. So the viewer at the front looks north-east.

| Part | x | z |
|---|---|---|
| Boulevard De Maisonneuve, from house to house | -15 to 10 | whole width |
| Rue Berri | whole length | -33 to -3 |
| Rue Saint-Denis | whole length | 91 to 112 |
| Rue Saint-Hubert | whole length | -132 to -116 |
| Rue Sainte-Catherine | 120 to 142 | whole width |
| **Orange tracks** | whole length | -19 to -14 |
| **Orange platforms** | -110 to 42 | round the tracks |
| **Green track line** | -4 to 10 | whole width |
| **Green platforms** | round the tracks | -50 to 102 |
| **Yellow track line** | -190 and on to the river | 99 to 102 |
| **Yellow platforms** | -77 to 75 | round the tracks |
| Square | 5 to 118 | -116 to -30 |
| University building, 18 m high; its church tower 80 m, at x 64, z 86 | 10 to 120 | 1 to 91 |
| Library, 21 m high | -173 to -15 | -3 to 48 |
| Old bus terminal, 6 m high | -168 to -23 | -108 to -33 |
| Bus terminal of today, with its building | -359 to -183 | -109 to -34 |
| Shopping centre and hotel, up to 80 m | 2 to 119 | -239 to -132 |

**How the platforms got their place.** The map has no platforms, only a stop point on each line. A platform of 152 m round each point fits the stairs in the platform diagram: the hall then lies over the orange line's southern half, and the orange line crosses the green platforms where the diagram has their stairs. Right to about 10 m.

**Height of the ground.** The corner lies 27.8 m over the sea. The ground is almost level to the north and falls 4 m to rue Sainte-Catherine. Its steepest part is about 3.5%.

## Levels

Height 0 is the corner of rue Berri and boulevard De Maisonneuve.

| Level | Height | From |
|---|---|---|
| Church tower's top | +80 m | Measured |
| Library's roof | +21 m | Measured |
| Rue Sainte-Catherine | -4 m | Measured |
| Hall and its corridors | -6.8 m | Guess: over the low orange room |
| **Orange platforms** | -10.7 m | Source |
| **Green platforms** | -16.8 m | Source |
| Passage over the yellow tracks | About -22.5 m | Guess: between the green and the yellow room |
| **Yellow platforms** | -27.4 m | Source |
| Foot of the soil | -31 m | Choice |

The rails lie about 1.1 m under each platform (guess). A train is 3.71 m high, so the green trains clear the orange tracks by about 2 m.

## The choices of block

Commercial–Broadway is 236 x 208 m. All three blocks have the same depth: z -133 to 112, from rue Saint-Hubert to rue Saint-Denis.

| Block | Size | Against Commercial–Broadway | Shows | Leaves out |
|---|---|---|---|---|
| **A. The station and the square (Tom's choice, 2026-12-28)** | 257 x 245 m: x -115 to 142 | 1.3 times | All six platforms, whole. The square, the university building with its church tower, five streets | It cuts the library and the old bus terminal in two |
| B. The same, with the whole library | 322 x 245 m: x -180 to 142 | 1.6 times | Also the whole library, the whole old terminal, and the tunnel where the yellow trains turn | Today's bus terminal, the shopping centre |
| C. Up to today's bus terminal | 507 x 245 m: x -365 to 142 | 2.5 times | Also today's bus terminal and its coaches | The shopping centre |

### Edges of A

| Edge | Cuts |
|---|---|
| Front, z 112 | The west side of rue Saint-Denis. The yellow room lies 5 m behind it, so it opens right at the cut face. The green tunnel comes out over it |
| Back, z -133 | The far side of rue Saint-Hubert. The green tunnel, and the corridor to the shopping centre |
| Left, x -115 | The library and the old bus terminal, each in two: 100 m of the library's 158 m stay, and 92 m of the terminal's 145 m. The orange platforms end 5 m before this face, so their room shows in section. The yellow tunnel lies 17 m lower |
| Right, x 142 | The south side of rue Sainte-Catherine. The orange and the yellow tunnel |

The cut library can show its floors, or a plain wall. Tom judges that at the buildings stage.

## How the view gets down

A cut face alone shows only the yellow line: the other two lie deep inside the block. So the ground between the station's rooms sinks too. The two streets over the station stay, as the bridges that they really are.

| From | Sinks | Then it shows |
|---|---|---|
| Rue Saint-Denis, the front | The soil on both sides of De Maisonneuve, to -22.9 m, with rue Saint-Denis, the library and the university building | The yellow line along the front face. The yellow room loses its roof. The green room comes to the viewer under its street, open on both sides. The orange line and the hall lie along the back of the pit |
| Rue Saint-Hubert, the back | The square, the old terminal and their soil, to -18.3 m | The orange line and the hall from close by, with the green line's east end. The yellow line does not show |
| The two sides | Nothing | The orange and the yellow tunnel in section, under the whole city block |

**It fits the kit as it is.** `makeCut()` has one foot for the walls that face the camera and one for the `earth` behind. Those are the two depths in the table. No shared file changes.

**How far one sees under a street**, worked out from the levels:

| Room | Open height | At a pitch of 30° | At 15° |
|---|---|---|---|
| Yellow | At the cut face | All of it | All of it |
| Green, at its ends | About 14 m | 24 m in: the whole room | The whole room |
| Orange | About 4 m | 7 m in: the near platform and one train | 15 m in: both tracks |
| Hall | About 4.5 m | 8 m in, of about 50 | 17 m in |

So the hall and the far orange platform need a low view. If that is too little on the grey block, a switch could take the two streets off. Tom decides that then.

**Cars** drive on rue Saint-Denis when it sinks. Commercial–Broadway has the same case, and its answer serves: they go with the strip (`sinkBuses()`).

## The grey block (built 2026-12-28)

| Part | How |
|---|---|
| Ground | The city's heights on a grid of about 8 x 7 m. Under the houses it is filled in evenly. The library's sunken garden, 6 m deep, is in it |
| Soil | Every room, tunnel and corridor is a box of air (`AIR` in `dims.ts`). The soil is cut round them, and so are its faces |
| Ground that sinks | Four pieces between the two streets, with all houses, trees and cars on them |
| Two streets | They stay, on columns. The columns' places are a guess |
| Rooms | Three pairs of platforms, 152 m long, at their published depths. Their width is a guess |
| Hall | A plain room over the orange line, with the round bench. No stairs yet |
| Tracks | Rails, strips for the tyres, guide bars |
| Trains | Plain boxes of nine cars: blue for orange and green, white for yellow |
| Houses | Outlines from the map, one height each from the city's model. The church tower has its real height |

The sun is turned, so that it shines into the station from rue Saint-Denis.

**Checked, 2026-12-28**, in the hidden browser pane: the first view, the other three sides, close views, heavy rain, night, and a window of 800 x 1000. No error but the missing favicon. Not checked: frame rate, a real phone, reduced motion.
`tests/berri.test.mjs`: the map lies on the block, the levels lie in order, each train clears its room, its tunnel and the columns, no room breaks through the ground, nothing that stays hides a line from its open side, and everybody stands on a floor.

**Known issues**

- The sunk ground before the station is wide and bare. The passages to the yellow line will cross it at stage 2.
- From the square the orange platforms lie in the shade. They wait for their lamps.
- The hall shows only at its corner. A low, close view looks into it.
- Houses that sink cast no shadow while they stand.
- No favicon: `tools/favicons.mjs` launches a browser, so Tom runs it.

## The first view

| View | Shows |
|---|---|
| **1. Over rue Saint-Denis, from the south-west (Tom's choice, 2026-12-28)** | All three lines at one time, with the square and its trees behind |
| 2. Over the square, from the north-east | The orange line and the hall, with the church tower behind |

## What moves

| What | How |
|---|---|
| Metro, green and orange | Trains both ways at the real rush-hour times |
| Metro, yellow | It ends here. A train lets its people out, goes on into the tunnel to turn, and comes back. The tunnel leaves the block 38 m past the platforms, so the turn itself does not show |
| All together | One train comes in about every 35 s, worked out from the times above |
| City buses | Lines 30, 427 and 747 stop on rue Berri (map). Wikipedia (FR) also has 50, and 358 and 361 |
| Cars | De Maisonneuve, Saint-Denis, Sainte-Catherine and Saint-Hubert are one-way on this block. Rue Berri goes both ways |
| Bicycles | Two-way paths along rue Berri and boulevard De Maisonneuve (map) |
| Coaches | Along rue Berri, to and from the terminal |
| People | Most of them change trains: from platform to platform, by the stairs between the levels |

In block A the map has 187 trees, 43 crossings and 52 points for traffic lights. One point can stand for one arm of a crossing.

## Vehicles

| Ready in `shared/vehicles/` | Use |
|---|---|
| Cars, vans, pickups, bicycles | As they are |
| `rapid`: a North American bendy bus with no poles | Bendy bus. That one runs on these lines is not confirmed |
| `coach`: a North American trolleybus | City bus, when it gets a kind with no poles |
| `subway`: three cars, 53 m | A stand-in in the grey block only |

| Missing | Size | Work |
|---|---|---|
| **New metro train**, nine cars on rubber tyres, for orange and part of green | [152.4 m; end cars 17.39 m, others 16.81 m; 2.51 m wide, 3.71 m high; 3 doors a side](https://en.wikipedia.org/wiki/MPM-10) | Medium. The first one needed |
| **Old metro train** of the 1970s, nine cars, for yellow and part of green | [2.5 m wide, 4 doors a side](https://en.wikipedia.org/wiki/MR-73). Its length and height are not found | Medium |
| City bus with no poles | 12.2 m | Small. Gare Centrale needs it too |
| Highway coach | Not measured | Medium. It can wait |

The metro's track is new too: two running strips for the tyres outside the steel rails, and a guide bar on each side. It belongs to this place, not to the vehicle.
Gare Centrale's tunnel can use the new metro train as well.
Each vehicle needs its own bean, Tom's yes, and goes to the Vehicles chat. No operator or maker names, numbers or logos.

## Ready and new

| Ready | Where |
|---|---|
| Block, light, rain, day, people, trees, lamps, cut | `shared/diorama/` |
| Reading the city's heights and turning the map | `transit/bake/montreal.py` |
| Rooms and tunnels as true holes in the soil | `transit/src/rotterdam/layer.ts` |
| Fare gates that people walk through | Commercial–Broadway |
| Ways, junctions, crossings, North American traffic lights | `transit/src/ways.ts`, `junctions.ts`, `crossings.ts`, `scene/heads.ts` |

| New | Size |
|---|---|
| The cross-shaped room: columns, hall, landings, 28 escalators | Large |
| The yellow room and its passages | Medium |
| Library, university building with its church tower | Medium |
| Square with its slope | Medium |
| Old terminal, houses on rue Saint-Hubert | Small |

## Stages

Each stage is one look by Tom, and the next one waits for his word.

1. **Grey block.** The ground, the streets, the three pairs of platforms in their rooms, plain boxes for houses and trains. The ground sinks.
2. **Station.** Hall, columns, stairs and passages, still grey.
3. **Orange and green trains.** The new metro train.
4. **Yellow trains.** The old metro train, and how it turns.
5. **Buildings.** Library, university building, church tower, old terminal. Still grey.
6. **Streets.** Kerbs, lanes, bicycle paths, crossings, traffic lights, bus stops.
7. **Road vehicles.** Buses, then cars and bicycles.
8. **People.** Platforms and stairs first, then the hall, then the pavements.
9. **Materials.** Round tiles, concrete, granite, the glass of the library.
10. **Square and trees.**
11. **Lamps.** Underground first: it is dark there by day too.
12. **Rain and dusk.** With the slow day.

## Weight and speed

Guesses until the grey block stands.

- **Download.** The places' code is about 2.25 MB in all before gzip, and Gare Centrale still grows. This one adds 250 to 350 KB. So the toy goes a little over the recommended 2.5 MB, and stays far under the comfortable 5 MB. Only the chosen place loads.
- **Triangles.** The aim is 1.2 million at most.
- **Depth.** The block goes 31 m down and 80 m up. The kit's field of 60 cm cells grows with that. The grey block shows the cost. If it is too much, the church tower stays out of the field.
- **Lamps by day.** Three dark rooms, so their lamps always burn.

## Data

| What | State | Licence |
|---|---|---|
| Heights of roofs and ground, 1 m grid, 2015 | Here: `eastvan/bake/raw/montreal/mns/`. It covers the whole block | CC BY 4.0 |
| Bare ground, 2015 | Here, as one XML file of 219 MB. Not read, and not needed: the streets give the ground | CC BY 4.0 |
| Map of this block: 5,076 objects, 2.2 MB, OpenStreetMap through the Overpass API | Here: `eastvan/bake/raw/montreal/osm/berri.json` (Tom, 2026-12-28: "Yes, download it"). Like the heights, it is not in git. It reaches at least 200 m past the block on each side | ODbL 1.0 |

## Risks

- **The pit.** From the front, the university building, the library and a street go. Gare Centrale has the same known issue. Here the pit holds the station, so it should look full. Tom judges it on the grey block.
- **The hall lies under a street.** See the table of open heights.
- **No plan with sizes.** The platforms' depth, length and place are known. The hall's size, the stairs and the passages come from diagrams without a scale, and from photographs.
- **Works.** The real station is being rebuilt. The plan shows it finished, without the lifts to the yellow line.

## Not confirmed

- The hall's floor height and size, and the width of the three rooms.
- The green platforms' place: the map has three stop points on that line, up to 30 m apart. The plan uses the one that fits the diagram.
- Whether the old bus terminal still stands. The map has it.
- Colours of both metro trains, and whether bendy buses run here.
- No photograph has been looked at yet. That comes with stage 2.

## Questions for Tom, one at a time

1. **Which block?** Answered: A, the station and the square (Tom, 2026-12-28).
2. **Which first view?** Answered: over rue Saint-Denis (Tom, 2026-12-28).
3. **One small map file more?** Answered: yes, and it is here (Tom, 2026-12-28).
4. The new metro train in `shared/vehicles/`?
5. **Build it grey?** Answered: "Yes, build it grey" (Tom, 2026-12-28).
