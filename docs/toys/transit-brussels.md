<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Brussels: Brussels-Midi (`transit/src/brussels/`)

A place in Transit hub ([transit.md](transit.md)), next to Classic and Vancouver. The Place tray in the bar (key P), or `?place=brussels`.

## Idea

The north end of the big railway station of Brussels, at true size and true to the map. 22 platform tracks run together into 15 on a viaduct. Trams pass under them in a covered street, beside avenue Fonsny. A tower of 150 m stands behind. A ticket hall and two metro levels lie under the covered street.
It is the third diorama on the shared kit. Trains run on the viaduct, metro trains and trams under the street, cars, trams and buses in the streets, and people walk between them. The block has its materials, lamps and trees. The red masts, all wires and the signs stand too, it can rain, and the city stands behind. The Sunday market has a switch in the Settings. All seven stages are built. The stages and the sources stand in bean `stimming-xo4w`.

## Rules

- What comes from the map comes from `bake/brussels.py`. Never move a street, a track or a platform by hand.
- Every other level lives in `dims.ts`, in metres, with its test.
- No operator, shop or maker names, numbers or logos.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-26: "this time it will be bruxelles midi -- somewhere iwth bus and tram lines nearby -- massie station too".
Tom, 2026-12-26: the block is "the north end"; the first view is "Over avenue Fonsny"; the trams are those of "A normal year"; the metro is there "From the start"; the trains are "The real mix"; the tower stands at "Full height"; the Sunday market comes "as a last stage"; the name is "Brussels".
Tom, 2026-12-26: "Yes, build it grey".
Tom, 2026-12-27, on the grey block and on trains as the next step: "ok".
Tom, 2026-12-27, on the trains and on the streets as the next step: "Good, build the streets".
Tom, 2026-12-27, on the cars and on the trams as the next step: "Good, now the trams".
Tom, 2026-12-27, on the trams and on the buses as the next step: "Good, now the buses".
Tom, 2026-12-27, on the buses and on the people as the next step: "Good, now the people".
Tom, 2026-12-27, on the people and on the materials as the next step: "Good, now the materials".
Tom, 2026-12-27, on the materials and on the lamps as the next step: "Good, now the lamps".
Tom, 2026-12-27, on the lamps and on the trees as the next step: "Good, now the trees".
Tom, 2026-12-27, on the trees and on the masts as the next step: "Good, now the red masts".
Tom, 2026-12-27, on the masts and on the trams' wires as the next step: "Now the tram wires".
Tom, 2026-12-27, on the trams' wires and on the signs as the next step: "Good, now the signs".
Tom, 2026-12-27, on the signs and on the weather as the next step: "Good, now the weather".
Tom, 2026-12-27, on the weather and on the city as the next step: "Good, now the city".
Tom, 2026-12-27, on the city and on the market as the last step: "Good, now the market".

## Controls

<!-- gen:bar -->
| Group | Holds |
|---|---|
| Choice | None |
| Actions | Place (P): the tray of places ([transit.md](transit.md), Places) |
| Slider | None |
| How to play | Drag, wheel or pinch, arrow keys, + and −, Home |
| Settings | Time of day (Slow day, Dawn, Morning rush, Noon, Afternoon, Golden hour, Dusk, Night), Weather (Dry, Light rain, Rain, Heavy rain), Sunday market (off, on), Look (Lively, Film), Detail (Low, Medium, High), Reset |
| Dev (`?dev`) | The toy's own group: Camera. The shared modules' groups: Daytime, Daylight, Weather, Wet ground, Puddle mirror, Block rain, Block light, Traced shadows, Lamp shadows, Probe GI, Block surfaces, People, Colour grade, Film, Cutaway, Slow TV |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block. A low view from avenue Fonsny looks into the metro station |
| Keys | Arrows turn and tilt, + and − zoom, Home goes back |
| Wheel, pinch | Zooms in at the pointer, or out to the whole block |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js |
| Libraries | three; `BufferGeometryUtils` |
| Importmap | Word for word |
<!-- /gen:stack -->

A block with depth and a camera that turns round it is a Scene.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/diorama/` | Parts, cutaway, surfaces, light, rays, camera, day, loop, people. Guide: `docs/guides/diorama.md` |
| `shared/stim.js` | `initPage` |
| `shared/conditions.js`, `daytime-fx.js` | The weather state and the hour |
| `shared/weather-fx.js`, `wetground-fx.js` | Dev rows and values of the weather and the wet ground |
| `shared/film-dev.js`, `fxrows.js`, `grade-fx.js`, `probegi-fx.js` | Dev rows and values |
| `shared/vehicles/index.js`, `sizes.js`, `vehicles-fx.js` | The trains, the metro, the trams, the cars, the buses, and their traced reflections |
<!-- /gen:shared -->

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `transit/src/brussels/` | See its `README.md`. The bundle is `transit/dist/brussels.js` |
| `transit/src/lines.ts`, `transit/src/shapes.ts` | Lines on a map, and shapes at an angle, for any place |
| `transit/src/ways.ts`, `transit/src/sight.ts` | Ways for road vehicles, and what a driver sees, for any place. Mechelen uses them too |
| `transit/bake/brussels.py` | Writes `map.ts` from the map data |
<!-- /gen:files -->

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with trains, lamps and rain. One more view of the scene, from under the street, feeds the puddles while the ground is wet.
The ceilings under the street and in the covered street give light of their own, or both would be black.
The tower, its low neighbours and the hotel are the kit's back walls: they sink when they stand between the eye and the station. The houses on the right do the same. They cast no shadow, because a shadow would stay behind when they sink.

## Materials

All surfaces come from the shared diorama kit (`shared/diorama/skin.ts`). The colours are read from Street View (2022 to 2024) and other photographs, and lie a step darker, or the midday sun burns them out. No sign, name or graffiti is there.

| Part | Look |
|---|---|
| Station house and the face over the covered street | Buff brick with concrete edges, a wide concrete roof over the pavement, and a grid of small windows |
| Viaduct on the square | Buff brick over concrete posts with doors between them. One hall has a concrete grid over its doors. The back has a grey metal edge |
| Platforms | Worn brown-grey slabs, a pale edge and a yellow line. Grey sheet on the roofs |
| Tracks | Brown ballast and concrete sleepers |
| Tower | Blue glass, darker low down, with the pale bands where the photographs have them |
| Hotel | Blue-grey stone, a strip of glass, and a round corner in beige |
| Houses on the right | Cream, white, grey and brown brick fronts over shops, with slate or tile roofs |
| Streets | Asphalt with lane lines, small grey tiles on the pavements, warmer ones on the squares, stone kerbs |
| Under the street | Pale tiles, beige stone walls, red columns on the upper level and orange ones on the lower |

The tall brick face over the covered street is not in the 3D map, which has only its two ends, 12 m high. Its height comes from those and from Street View.
Guesses: which house has which colour, the look of the low halls beside the tower, and which metro level has which columns.

## Lamps

The posts and the lights under the roofs come on at dusk, and their light is worked out once, when the page opens. The strips on the ceilings always burn.

| Place | Lamps |
|---|---|
| Avenue Fonsny | Tall slim posts on the strip in the middle, with an arm over each road |
| Squares | Dark masts with four heads |
| Side streets | Lower posts with one arm or two |
| Platforms | Two long lines of white light under each roof, and white posts with two heads past it |
| Covered street | Yellow lamps beside the columns, over the buses and the trams |
| Hall and metro | Lines of white light on the ceilings |
| Windows | About a third of them light up. In the tower some floors have a few lit panes |

The kinds of lamp follow Street View (2024). The map has no lamp on this block, so their places are guesses, 57 posts in all.
On the platforms the light is paler than in the streets. One height parts the two, so a wall over 5.8 m has the pale light too.

## Trees

The 61 street trees of the map stand on their true places, each in a small open bed. They come from the shared trees (`shared/diorama/trees.ts`).

| Kind | Where | Look |
|---|---|---|
| Honey locust | The square, the front of avenue Fonsny | Wide and light, yellow-green |
| Pin oak | The left end of the avenue, the second street | Taller than wide |
| Callery pear | Along the second street, at the back | Narrow and dark |
| Silver linden, flowering ash, alder | The square at the back | Small crowns in three greens |
| Turkish hazel, Norway maple | By the bus station and the hotel | One maple, two hazels |

The kind, the step of 5 m in height and the girth of the trunk come from the map. The exact height and the colours are guesses. All stand in their summer leaves.

## Masts and wires

Seven pairs of red lattice masts, 24.5 m high with a bare grey top, stand beside the viaduct. The last pair stands past the block, where the lines fade. Wires hang between the two masts of a pair, across all tracks, and hold the wire over each track. No beam stands over the tracks.
The front masts stand before the bays that the viaduct's wall has for them on the map, about 30 m apart. The back masts and the height are read from Street View, and fit those within 2 m. The pair at the bridge over the second street is a guess.
At the platforms grey masts come up through the roofs, with an arm to the track on each side. Their places are guesses.
The contact wire hangs 5.31 m over the rails, where the pantographs of the trains are. Above it a second wire sags from row to row. All wires are 3 to 3.5 cm thick, which is more than the real ones, or they would not show.

Over each tram track hangs one wire, 4.2 m over the rails. The ceiling of the covered street allows no more, and the trams' pantographs have one height. In the open the real wires hang higher. 16 grey poles, 7.6 m high, hold them with an arm over the tracks. In the covered street, under the bridge and on the two lower levels short holders hang from the ceiling. The metro takes its power from a rail, so it has no wire. Street View shows such poles beside avenue Fonsny. Their places are guesses.

## Signs

No sign has a name, a line number or a logo. The numbers are the track numbers of the map.

| Place | Signs |
|---|---|
| Platforms | Blue boards with the two track numbers and an arrow to each side: on the end of each roof, and two under it. Small dark screens with lines of light |
| Hall under the tracks | Over each stair, the numbers of the tracks up there. One big dark board with amber lines |
| Ticket hall, metro, covered street | Blue boards with arrows and pictures of a train, a tram, a bus and stairs |
| Streets | The blue sign before each crossing over a road for cars, a no entry sign at the covered street, and poles at the stops of the buses and the trams |

The kinds of sign follow photographs. The real boards on the platforms show the station's name, where ours show the numbers. All places are guesses. The lines on the screens are not text, and they do not change.

## The city behind

Behind the block the city goes on for 190 m and fades into the dark (`scene/city.ts`). When the camera looks from behind, it is gone.
The streets, the outlines, the heights and the 111 trees come from the map. The walls, the windows and the colours of the roofs are guesses. The ground is flat.
On the left stands the long office block along the tracks. In the middle lies a large empty lot. The rows of town houses stand at the far end and on the right.
At dusk about a third of the windows light up. The streets of the city have no lamps.
The cars and the buses drive on into the city and leave where it is dark. Nobody walks there, no tram runs there, and its streets have no lines and no kerbs.

## Sunday market

A switch in the Settings, off at first (Tom, 2026-12-26: "Yes, as a last stage"). It fills the square on avenue Fonsny with 40 stalls.
The look follows a photograph of 2015: long white tents, pointed tents side by side, and tilted cloths with stripes. They sell fruit and vegetables, clothes, flowers and small things. Blue crates and cartons stand behind them. No stall has a name.
`market.ts` lays the stalls in rows beside the ways that people take over the square on any day, and clear of the trunks and posts. So the switch changes no way.
About 160 buyers walk from counter to counter and stand a while at each, and 55 sellers stand behind. They come on top of the people of the hour, and are gone late at night. A phone shows half of the buyers.
The market is a set of parts of its own (`scene/market.ts`). The bounced light does not know it. Its shadows come from the shadow map, and rain stays off what lies under a cloth.
The place of each stall, what it sells and the number of people are guesses. The real market is far bigger: it goes on behind the station and along the streets. The vans of the sellers are not there.

## Weather and hours

The weather comes from the shared diorama kit: the drops, the wet ground, and a mirror for the streets. The wind blows along the avenue, to the right end.
Rain falls in the open only. A picture of the block from above tells what lies under a roof, so the covered street, the hall and the ground under the platform roofs stay dry. Trees and wires do not stop the rain.
Streets and squares have puddles that mirror. The ballast on the deck gets wet and dark, and has no puddles (Tom, 2026-12-27: "Yes, fix the stones"). The platform roofs get wet and have no puddles (Tom, 2026-12-27: "Yes, drain the roofs"). The platforms, 6.5 m up, have puddles that do not mirror the scene.
The page opens with the slow day: an hour takes a minute, and the night goes faster, as in the other places. A choice in the Settings holds one hour.
`busy.ts` has the people and the traffic for each hour. All its numbers are guesses.

| Hour | People | Trains, trams, buses, cars |
|---|---|---|
| Deep night | About 40 | A few |
| Plain day | About 640 | Nearly all |
| Rush hours | Up to 860 | All |

## Trains

One train at a time on each of tracks 3 to 21. It runs in at up to 47 km/h, brakes, stands for 30 seconds to 2 minutes with its doors open on the platform's side, and leaves. About five trains move at any time.
The ways through the switches are the map's own. A train holds its whole way to the city, and no other train may use a way that crosses or joins it. A train that has no way yet waits: at the platform with its doors open, or in the dark past the block. Who waits longest goes first.
They keep left (Tom, 2026-12-25, for the Belgian places): of each two tracks into the city, the left one leads there and the other one comes back.

| Tracks | Trains |
|---|---|
| 3 to 6 | The blue one to London, 399 m; the red one to Paris, 200 m; the white German one, 200 m |
| 7 to 21 | The IC with five coaches; the Belgian one-floor train, alone or two together |
| Under the street | On each level one metro track and one tram track. Metro trains of five cars, 88 m, and trams of 32 m, in Brussels colours |

On the upper level the metro runs north and the trams south, and on the lower one the other way round. They come out of the north wall's tunnels, and run on past the front face as the streets do.
Which train uses which track, and all the seconds, are guesses. No train has a name, a number or a logo.
Still to come from the mix that Tom chose: the two-floor train in Belgian colours, and the modern local train.

## Cars

33 cars drive on 18 ways over the streets of the map, by its one-way rules. They keep right, and drive 30 km/h at most, which is the limit of the whole city.
No traffic light stands on this block on the map.
Cars stand in the bays along the front side of avenue Fonsny, between the trees. The bays come from the map. Parked cars have their lamps off.
How many cars there are, their kinds and where they go are guesses.
From two side streets on the front, all cars turn right. A bus may turn left from the one in the middle.
The covered street and the lanes beside it are closed to cars on the map.

## Trams in the street

Trams of 32 m in Brussels colours run on the ways of lines 51, 81 and 82 on the map, in a normal year. They show no number.

| Way | Runs |
|---|---|
| From the west | Along avenue Fonsny, round the bend, through the covered street, into the tunnel |
| To the west | Out of the tunnel, and the same way back |
| To the second street | Out of the tunnel, along the square, under the tracks, and to the back of the block. There the driver changes ends for about a minute, and the tram runs home |

All stop in the covered street, with their doors open on the platform's side. About one comes each way in 75 to 90 seconds. That is more often than in the city, and a guess.
The tram tunnel's mouth in the covered street is a dark opening with a level floor. The real one goes down.

## Buses

City buses of 12 m and bendy buses of 18 m run on the bus ways of the map, and stop where the map has their stops. They show no number and no name. Most have the Brussels colours, and the others the Flemish ones.

| Way | Colours | Runs |
|---|---|---|
| Round the covered street (three stops) | Brussels | From the west on the trams' lane, up one side of the covered street and back down the other. Then to the west again, or over the avenue to the side street |
| From the middle side street to the west | Brussels | Left onto the avenue, with a stop at the kerb |
| Between that side street and the back, both ways | Flemish | On the trams' tracks along the square and under the viaduct, then along the street behind it |
| Round the tip of the bus station | Both | From the city and back to it, with a stop at the platform |

How often they come is a guess. The yellow and red Walloon buses, which the map has too, are left out: no model has their colours.

## Junctions

Cars, buses and trams share one rule (`junctions.ts`). Before a junction each asks for its whole way through it, and holds it until its rear is past those that it crosses. Two ways that cross or join are never in use together. Who asks first goes first, and trams ask a little earlier. One such junction lies in the city, behind the bus station. Nobody drives in who could not drive out.
On avenue Fonsny this makes a queue at times. In the tests the longest wait was about three minutes.

## People

640 people at one time in a plain hour, and half of that on a phone. They come in at the faces of the block, at the far ends of five platforms and at the ends of the ticket hall. They walk the quickest way to a stop, wait, board and get off. Others ride in the trains, the metro, the trams and the buses.

| Place | How people reach it |
|---|---|
| Platforms of tracks 3 to 20 | Nine stairs from the hall under the tracks, where the map has them. The real ones start past the block and have a landing half-way. For tracks 3 and 4 the map has a lift |
| Trams in the covered street | From the platforms' far end, or from the crossing at the open end |
| Ticket hall | Stairs from the square |
| Metro and trams below | Stairs from the hall to the wide platform on each level. Four steps join its high half, for the metro, to its low half, for the trams |
| Buses | From the pavement at six stops. When a bus opens, people use its actual door positions. The rear doors of a bendy bus follow its rear section. |

16 zebra crossings lie where the map has them. Some of the map's long ones are cut in two, at a strip where people can wait. Cars and buses let people go after a few seconds, and nobody stops on a crossing in a queue. People let a tram go first. While a tram stands at its stop they may cross before it, and it waits for them.
One crossing of the map is left out: before the station it goes over the avenue and the trams in 19 m, with no place to wait, and nobody found a gap there.
How many people there are, and where they go, are guesses.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The trains and the cars run until Slow TV sleeps. A hidden page stops |
| Reduced motion | A drag turns with no ease and no throw; the trains, the cars and the people stand still |
| Start-up | Shell default. A build error or a failed module shows the fail line |
| Measured | 2026-12-27: 20 forced frames took 8.2 ms each in the home view at 2768 by 1768 pixels, with about 1.3 million triangles in 59 calls, the shadow map included. Mechelen took 8.7 ms in the same test. With all traffic, the people, the materials, the lamps and the trees there are about 2.9 million triangles in 161 calls. On the same day a frame took 23 ms at best, at 1501 by 932 pixels, with the trees and without them. The time went up to 100 ms at some moments in a hidden pane, with the cause unknown. A step of all that moves takes about 0.5 ms. With rain a frame took 45 ms at best, and 25 ms dry in the same test (1501 by 932 pixels, hidden pane). With the city behind a frame took 22.5 ms, against 17.3 ms without it (same test, a quiet Mac). The market adds about 1 ms. Not measured in a free run, nor on a phone |

## State and storage

| Key | Holds |
|---|---|
| `stimming.brussels.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: tracks, platforms, trams, metro, streets for cars, trees | Data | ODbL 1.0 | `CREDITS.md` |
| UrbIS, Brussels Region: buildings and bridges in 3D, street surfaces | Data | CC0 1.0 | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/brussels.test.mjs`, `tests/brussels-streets.test.mjs`, `tests/brussels-people.test.mjs`, `tests/brussels-lamps.test.mjs`, `tests/brussels-trees.test.mjs`, `tests/brussels-wires.test.mjs`, `tests/brussels-signs.test.mjs`, `tests/brussels-city.test.mjs` and `tests/brussels-market.test.mjs`: each of the 19 tracks finds its way through the switches to the city. The tracks lie on the viaduct, and a train clears every platform. A tram fits in the covered street. The metro's platforms stand in their room, a train clears them, and the stairs land on a floor. The tower stands whole on the block. Everybody stands on a floor. In 30 minutes of the timetable no two trains touch, and no two hold ways that cross. The trains never jump, stop beside their platforms, and open their doors only there and only on that side. Every track gets its turn. The metro fits its platform. Every way of the cars stays on the road and clears the bridge's columns. Every tram clears its platforms, the columns and the tunnel's mouth. Every bus keeps to the road and clears the columns. In 15 minutes no car, bus or tram touches another one, none drives too fast, and none gets stuck. A way leads from each stop and gate to each other one. In 4 minutes people board everywhere, nothing that drives meets them, and nobody waits 3 minutes at a crossing. No post and no trunk stands in the way of a car, a tram, a bus or a person. The night is quiet, and the rush hours are the busiest. With less to do, fewer vehicles come. The city stands behind the block, and no car or bus comes in or leaves where the city shows. No stall stands in a way, a trunk or another stall, and no buyer walks through one.

## Known issues

- Rain makes a frame almost twice as slow.
- The city has no lamps, so its streets are dark at night.
- The street is flat here. The real one falls about 1 m under the tracks.
- The depth of the lowest platform is known. The heights of the ticket hall and the upper platforms are guesses.
- The platform roofs' height, and the size of the arched roof on the west side, are guesses from photographs.
- The map puts some platforms up to half a metre too near to a track. The bake moves those edges to their place beside the track.
- The sun is right at noon only. The shared sun moves the other way on this map, so the afternoon light comes from the east.
- The bus stops have no shelters. The platform of tracks 3 and 4 has no board under a roof, since the arched roof covers it.
- The wires have no insulators, and no wire crosses the junction before the station.
- On 2026-12-27 one person stood on avenue Fonsny, off any crossing, in one view of the page. It did not come back in 7 minutes on the page and in 53 simulated runs of 4 minutes. The cause is not known.
- No stairs lead to the platform of tracks 21 and 22, nor to the narrow platforms under the street. The people there only stand.
- Nobody boards at the bus station. The pavement before the station's house has nobody, since the house fills the space under its canopy.
- Nobody walks east of the second street.
- On the west side a train may wait up to five minutes for the switches, since nine tracks share two into the city.
- The trams go into a level, dark opening. The real ramp down to the tunnel is not built.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-xo4w` |
| Plans | In the bean |
| Version | None |
