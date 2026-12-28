<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, Vancouver: Commercial–Broadway (`transit/src/broadway/`)

A place in Transit hub ([transit.md](transit.md)), next to the first one, Classic. The Place tray in the bar (key P), or `?place=vancouver`.
Tom, 2026-12-26, on Transit hub and this block: "One toy, pick a place".

## Idea

A block of East Vancouver round Commercial–Broadway station, at true size and true to the map. A trench 18 m deep holds a freight line, and the lower station on a ledge over it. Two street bridges cross it, and a raised guideway curves over it to the upper station.
It is the second diorama on the shared kit, after Transit hub. All stages are built: the block has its colours and surfaces, plain fronts on the buildings, green banks and trees, a freight train runs through the trench, it can rain, the lamps burn in the dusk, and the mountains stand behind. The stages and the sources stand in bean `stimming-w4ls`.

## Rules

- What comes from the map comes from `bake/map.py`. Never move a street or a track by hand.
- Every other level lives in `dims.ts`, in metres, with its test.
- No operator, shop or maker names, numbers or logos.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-25: "True to the map". "Today". "Along the trench" is the first view. The freight train: "No, it just comes".
Tom, 2026-12-25: "Yes, build it grey".
Tom, 2026-12-25, on the grey block: "how did you get it so close to the real thing".
Tom, 2026-12-26: "Good, build the trains".
Tom, 2026-12-26: "Good, build the streets". "Good, build the buses". "Good, add the people". "Good, add materials". "Good, plant the green".

## Controls

<!-- gen:bar -->
| Group | Holds |
|---|---|
| Choice | None |
| Actions | Place (P): the tray of places ([transit.md](transit.md), Places) |
| Slider | None |
| How to play | Drag, wheel or pinch, arrow keys, + and −, Home |
| Settings | Weather (Dry, Light rain, Rain, Heavy rain), Time of day (Slow day, Dawn, Morning rush, Noon, Afternoon, Golden hour, Dusk, Night), Look (Lively, Film), Detail (Low, Medium, High), Reset |
| Dev (`?dev`) | The toy's own group: Camera. The shared modules' groups: Daytime, Daylight, Block light, Traced shadows, Lamp shadows, Probe GI, Block surfaces, Vehicles, People, Colour grade, Film, Cutaway, Traffic sim, Slow TV |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Click or tap | Nothing |
| Drag | Turns and tilts the block |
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
| `shared/conditions.js`, `daytime-fx.js`, `weather-fx.js`, `wetground-fx.js` | The weather state, the hour, the wet ground |
| `shared/film-dev.js`, `fxrows.js`, `grade-fx.js`, `probegi-fx.js` | Dev rows and values |
| `shared/vehicles/index.js`, `sizes.js`, `springs.js`, `vehicles-fx.js` | The cars, the North American buses (`coach`) and the driverless metro (`metro`), traced reflections, springs, Dev rows |
| `shared/trafficsim.js` | Paths, lights, drivers, Dev rows |
<!-- /gen:shared -->

## Files

<!-- gen:files -->
| File | Role |
|---|---|
| `transit/src/broadway/` | See its `README.md`. The bundle is `transit/dist/broadway.js` |
| `transit/bake/map.py` | Writes `map.ts` from the map data |
| `transit/bake/ridge.py` | Writes `ridge.ts`, the outlines of the mountains, from the height map |
| `transit/bake/downtown.py` | Writes `downtown.ts`, the outline of downtown's towers |
| `broadway/index.html` | The old address. It opens this place in Transit hub |
<!-- /gen:files -->

## Render pipeline

As Transit hub (`docs/toys/transit.md`), with trains, cars, buses, people and lamps.
The strip of land behind the trench is the kit's `earth`: it sinks when it faces the camera, with the street and the houses on it. Commercial Drive stays, under its traffic (Tom, 2026-12-27: "Fix the Drive's end"). The guideway's one column on the strip sinks too (Tom, 2026-12-27: "Fix the column"). Its shadow and its bounced light stay.

## Trains

One train on each of the four tracks: four cars, no driver. They keep right. The upper tracks have the newer trains, 68 m long. The lower tracks have the first cars of 1985, 50 m long (Tom, 2026-12-27: "also the millenium line runs mark 1 skytrains -- have to model those too").
The bake rounds the corners of the map's tracks, as rails are bent (Tom, 2026-12-27: "smoothen the skytrain tracks"). No track moves more than 0.6 m.
A train runs in at 11 m/s on the guideway or 14 m/s in the trench, brakes at 1 m/s², stands about 24 s, and leaves. The track is then empty for about 26 s.
The doors open on the side of the platform. The upper track to the north-west lies between two platforms, so both sides open.
The place opens with a train at each station and one on the curve over the trench.
Both kinds follow photographs of the trains here (`shared/vehicles/`, `metro` and `firstMetro`). They have no operator name, number or logo.

A freight train comes now and then, and nobody calls it (Tom, 2026-12-25: "No, it just comes"). It goes 24 km/h, does not stop, and is longer than the trench, so it takes about two minutes. Then the line is empty for two to four minutes. The place opens with one on its way in.
Two diesel locomotives pull 24 to 38 wagons, in blocks of one kind: well cars with containers, most of them two high, grain hoppers and tank cars. The make-up, the paint and the direction change each time.
The speed, the times and the mix are guesses. The models follow photographs and the usual sizes here, with no operator name, number or logo.

## Streets

Up to 45 cars drive on Broadway and Commercial Drive, at up to 50 km/h. The lanes follow OpenStreetMap's lane tags, bus lanes included: cars keep out of those.
One corner has lights: Broadway 30 s, its left turns 14 s, the Drive 33 s. That is long enough for a slow person to cross. The heads hang on arms over the far side, as they do here.
The map gives the Drive no lane for a left turn, so nobody turns left from it.
Cars that turn right give way to the people who walk beside them.
SUVs, sedans and pickups are the most common. The paint and the driving model are Transit hub's.
A car that waits too long to turn right from Broadway, beside a full bus lane, goes straight on.
The middle lines are yellow. The buses' lanes on both bridges are red, as in the photographs.

## Buses and wires

Six routes run, with the stops of the operator's station map (June 2020). One bus comes on each about every 65 to 80 s, stands 15 s at its stop, and opens its doors only there.

| Bus | Runs on | Stops |
|---|---|---|
| Trolleybus, 12.5 m | Broadway, both ways | Past the corner to the east; before it to the west |
| Bendy trolleybus, 18.5 m | The Drive, both ways | Past the corner, both ways |
| Fast bendy bus, no wire | In on Broadway and left onto the Drive; round behind the trench; out on Broadway to the west | On the Drive's bridge, to let people out; on Broadway's bridge, to start |

The stops follow Street View (Tom, 2026-12-27: "lets add the bus stops"). On the Drive, the stop to the north has two glass shelters between the street trees, and the stop to the south has one double shelter, with wooden benches. On Broadway to the west stands a long canopy on four posts. The panels at their ends have plain shapes and no adverts. The other three stops have a sign alone, as in the pictures. A lamp hangs under each roof, and the ground under it stays dry. People wait under the roofs, never behind the glass, because they go straight to a door when it opens (`src/broadway/shelters.ts`, and `clearToDoor` in `people.ts`). The first shelter to the north is 1 m shorter than the real one, to clear a tree.
The fast bus ends here, and turns round on the road north of the trench (Tom, 2026-12-27: "Buses on that road"). It leaves its people on the Drive, turns right past the bridge, waits at the south kerb for 50 s with its doors shut, and comes back to Broadway over a short bridge at the block's east end. The next one queues behind it. In a run of 45 minutes, one or more buses stood there for about two thirds of the time.
The way is after the map and Street View (July 2024). The seconds and the place of the row are a guess. The three routes of the fast bus are one trip of one bus (`NEXT` in `lanes.ts`).
When the strip sinks, a bus on it goes in one step, and not with the ground (`sinkBuses()`).
The kerb lanes over both bridges belong to the buses.
A bus moves over into the cars' lane when it is free, and the cars let it in.
The wires follow the streets that the map marks with a trolley wire. They hang from cross wires between the city's own lamp posts. A post that the map puts on the road moves out to the kerb.
The wires hang 5.5 m over the street, and lower under the guideway. Each pair of poles turns to its wires.
The buses follow photographs of the ones here. They have no operator name, number or logo.

## People

From 36 people at night to 1170 in the morning rush are here on a normal screen, and half as many on a phone (Hours, below). They come in at the ends of the pavements or out of a train or a bus. Each one walks to a stop, waits, boards and rides away, or walks off the block.
They walk on eight floors: the four corners of the street, the hall over the trench, the lower platform, and the upper floor of each station house with its bridge and platform. Stairs and a ramp join them. In the south lobby one flight leads up to each platform, near its real place, and one more leads up from 10th Avenue.
They cross at the four zebras while their light is green, and only when they have the time to reach the other side.
Up to 24 people get off a fast bus on the Drive's bridge. The most common goals are the fast bus and the lower trains.
People ride in the trains and the buses too.
Each of the two station houses has a hole in its upper floor for the stairs. The big house's stairs come up from the hall, as on the map.

Tom, 2026-12-27: "Good, fare gates". Five rows of gates, 22 lanes in all, stand behind the station's doors: one row at each of the two doors north of Broadway, two in the lobby south of it, and one behind the door on 10th Avenue. Nobody comes to a train without one.
Tom, 2026-12-27: "you invented an entrance where the shoppers drug mart is". The doors are at their real places now: on Broadway between the brick house and the drugstore, on the Drive beside the trench, and south of Broadway beside the market. The drugstore fills the ground under the guideway (Buildings, below).
People who go in keep to the right half of a row, and people who come out take the other half. Each row has one wide lane for both ways. The dark paddles slide away for each person, and shut after.
The cabinets, the round readers and the beams follow photographs, with no words on them. Where each row stands behind its door is a guess.

## Materials

Each part has a surface of the shared Block surfaces, in a colour read from photographs: slabs of 1.2 m on the pavements, tiles of 0.8 m on the platforms, worn asphalt, concrete, brick, wood under the lower roofs, painted steel, and brown track beds.
A yellow strip runs along each platform's edge.
The buildings keep their true place and height. The ones that are not named below have one plain look each. They have shop windows on the big streets, windows over them, a roof edge, and a few machines on the roof. The fronts are simple, and not copies of the real ones.

Tom, 2026-12-27: "pay attention to the buildings around the intersection etc. . faregates-- the safeway -- rio theatre etc". They come one at a time (bean `stimming-1lga`).
The theatre on Broadway is the first. Its front follows Street View (July 2024): dark tiles, a white and red arch, a red upright sign, a round marquee over the doors, and striped awnings. It is 16.6 m wide and 13 m high; both are read from the pictures. The bulbs, the red tubes and the doors light up in the dusk. The sign is blank, and nobody can read the board.
The drugstore north of Broadway stands under the guideway and east of it: one storey, brick piers, wide windows, a red band and a thin canopy, with no name. Its outline is on the map (`bake/map.py`); its part under the guideway follows Street View.
The big market south of Broadway (Tom, 2026-12-27: "Right, do the Safeway") has its outline from the map, and its fronts from Street View: olive walls over terracotta panels, pale piers with round lamps, trellises on Broadway, and a gabled porch with a plain red disc at the car park. No name and no logo.
Its car park (Tom, 2026-12-27: "Good, car park next") follows the view from the air: four double rows of bays at 60 degrees in yellow paint, one-way lanes with arrows, kerbed islands with a tree and shrubs, and three lamp posts. 35 cars stand in 56 bays with their lamps off, and never drive. The way in is on Broadway, and the way out on 10th Avenue.
The station's south lobby lies beside it under the platforms: a white front with two wide doors, glass on the west side, and closed rooms in the middle.
The shopping centre on the south-west corner (Tom, 2026-12-27: "The glass bank") has its place from the city's outlines, and its fronts from Street View: a green-blue glass wall of three storeys on Broadway, a blank blue band, dark red canopies, a low concrete front on the Drive, a roof of three teeth, a metal stair tower, and a raw concrete part at the block's edge. In the dusk the ceiling lamps of some rooms show behind the glass. No name and no logo.
The bank on the north-west corner (Tom, 2026-12-27: "Dark bank and clinic") follows Street View: two storeys, dark blue-green brick piers with deep windows, pale boards, a dark band of windows, and a blank red band round the corner. The health centre beside it has five bays of glass between brick piers, white louvres, a canopy along the street, and a pale top floor that stands back. It is newer than the city's outlines, so `bake/map.py` gives it its place, from the bank to the block's edge. The painted picture on the bank's lane side is left out: that wall is plain ochre. No name and no logo.
The bank and the health centre stand 1.9 m farther west and 1 m farther north than on the city's map (Tom, 2026-12-27). There the wide roads of the map left a pavement of 1.4 m; now it is 3.4 m or more.
The brick house on the north-east corner (Tom, 2026-12-27: "Brick house, white bays") has seven bays on the Drive and three on Broadway, after Street View: white panels under wide windows between brick piers, glass corners, louvres over the windows, and a glass canopy round the corner. One shop is closed with white boards, and one has a blank orange band. Its bays are fitted to the city's outline, which is a little shorter than the house in the pictures. No name and no logo.
The closed bank on the south-east corner (Tom, 2026-12-27: "Closed grey bank") follows Street View: one low floor of raw concrete, deep bays of dark glass, dark brown boards that slope down from the roof's edge to the glass, white blank boards, and a blue wire fence round both streets. Nobody can walk inside the fence. Its windows stay dark at every hour. A small shop at its south end is open, with a blank white board, and lights up in the dusk. Its front on Broadway is fitted to the city's outline, which is 2 m shorter than the house in the pictures. The advertising board on the roof is left out. No name and no logo.
The station's front stands beside the drugstore: a white beam with a blue field on two white piers, and a glass roof as far as the gates.
Two roofs north of Broadway follow Street View (Tom, 2026-12-27: "Station roofs"). A silver wing covers the forecourt between the brick house and the track. It climbs in a curve from 10 m to 15 m over the street, on five white masts with four struts each, and its outline is on the map. The old station hall beside the track has an arch over walls of glass with tall fins. The arch comes down over the stairs, so nobody walks at that end of the upper floor. Both stand in `src/broadway/roofs.ts` and `scene/roofs.ts`.
The lower platform follows photographs (Tom, 2026-12-27: "we gotta clean up the station building and hte millenium line platforms too"). The lower line does not lie on the trench's floor. It runs on a ledge about 10 m over the freight line, held by a concrete wall with piers, and about 7 m under the station's hall (Tom, 2026-12-27: "Yes, true height"). The city's height lines show the trench without the ledge, so its height is read from photographs and a published section of the station: right to about 1 m.
A metal roof with two round wings and seams covers the platform, on round concrete columns, with timber beams and one white beam under it. A second one like it stands over the hall and the upper part of the two escalators, on white struts. The hall has glass rails, a lift in a glass tower, and a glass bridge with white bars to the big house. The platform has glass screens with benches and blank maps, boards of amber lines that nobody can read, lines of light over both edges, and a rail at each end. Planted concrete steps hold the north bank. The places along the platform are a guess. All of it stands in `src/broadway/lower.ts`, `scene/lower.ts` and `scene/station.ts` (`hall`).
A black iron fence 3.9 m high stands on both sides of the Drive's bridge and turns the corners (Tom, 2026-12-27: "missing wall and fence here"). It has low boards, thin bars and a rail that goes up in a wave from post to post, after Street View. It runs on along the trench to the station's hall and to the block's edge; there its place is a guess. A concrete wall closes the gap between the drugstore and Broadway's bridge. They stand in `src/broadway/fence.ts` and `scene/fence.ts`.
The rest of the upper station follows Street View too (Tom, 2026-12-27: "Lattice frames"). White trusses hold both sides of the bridge to the new platform and of the upper hall north of it. The new platform's hall has a lattice of crossed bars in two rows on its east side, and a glass roof that slopes down to the old platform. The old platform and its bridge have walls of glass and a metal roof with round edges. Nine hoops of white tubes, 10 m apart, hold the guideway's beam and go up and over that roof. The heights are read from the pictures; the floors keep the height of the trains' doors, so the bridge is about 1 m higher than the real one. The hall's west wall moves in by up to 1 m, because on the map it lies in the way of the trains. All of it stands in `src/broadway/frames.ts` and `scene/frames.ts`.
The station's door on 10th Avenue stands at the south end of the platforms (Tom, 2026-12-27: "10th Avenue door"). After Street View it has a white beam with two blank blue fields, a wide way in to a row of gates and two ticket machines, a glass door, a white pillar with a map, and shut rooms for bicycles behind glass. One flight leads up to the old platform. A glass wall on the lane joins it to the south lobby, and a wall inside parts the two. People come in from the east end of the avenue too. The block ends in the middle of the avenue. All of it stands in `src/broadway/south.ts` and `scene/tenth.ts`.

## Green

The 113 street trees stand where the city's tree list has them, with its height and kind: maples, lindens, narrow street trees, cherries, ironwoods and laurels. A tree that the map puts on the road moves to the kerb.
The rest is a guess from photographs: about 45 trees and low shrubs on the south bank, thick bushes on the steep north side, and weeds on the trench's floor.

### The strip north of the trench

Tom, 2026-12-27: "Trench's north side". The block goes 24 m farther back for it, to 124 m behind its middle; the heights of the land are still fitted to the part up to 100 m.
After Street View (December 2020 and July 2024) a wire fence, bushes and a path run along the trench's edge. The road behind them is one in the west, with a double yellow line, and two halves in the east, with a strip of bark, clipped hedges and small trees between them. Dry grass and the city's trees stand on both sides.
Behind the far pavement are hedges, fences and gardens with 13 houses. Their outlines, their heights and the kind of their roofs are the city's (2009). Their colours, windows, doors and porches are a guess, and so are the 44 tall garden trees. A pitched house that the block's edge would cut is left out.
All of it stands in `src/broadway/north.ts` and `scene/north.ts`, and sinks with the earth. The road's two halves are not in `map.ts`, which has only the north one.
It is summer. The leaves do not move.

## Mountains

Tom, 2026-12-27: "Mountains", then "Dark shapes" from two trial looks (the other had snow). Flat blue outlines of the North Shore stand behind the block, the far ones paler, and fade out at the foot.
Their shape, their direction and their angle over the horizon are true (`ridge.ts`, from a height map with a grid of 30 m). In the first view they stand to the right, over the houses, and low in the west, over the strait. They go on past the north and the north-east (Tom, 2026-12-27: "The north-east peaks") and end in the east, where the land is flat.
Downtown stands before them on the left as one flat outline, a little brighter than the hills (Tom, 2026-12-27: "minimal silhouette of dt"). Its shape is true too (`downtown.ts`): the towers over 30 m, from the city's measured roofs and from OpenStreetMap.
Two things are not true. The outlines stand on a ring 480 to 720 m from the block, not 6 to 34 km. Their foot lies 22 m under the street, because the first view looks down and would have the true horizon at its top edge.
They dim with the sky, but slower, so that they still show at dusk. Rain clouds hide the tops first. The shapes are the kit's Far ridge (`shared/diorama/ridge.ts`; Dev group Far ridge).

## Rain

Tom, 2026-12-26: "Good, add the rain". The choices are those of the Classic place, and the place opens dry.
The rain falls on the streets, the roofs and into the trench, with a wind from the south-east; the wind's direction is a guess. It stays dry under each roof, both bridges and the guideway: the kit draws the block once from above, and the wet ground and the drops read that picture.
The streets here climb 2 m in 100 m, so the puddles' mirror lies in that slope. The trench gets wet. Its ballast drains, so it has no puddles.
The sky in the puddles is weaker than the kit's own (`puddlemirror`, `sky` 0.3), or the pavement far off turns white.
The traffic and the people do as in dry weather. Nobody has an umbrella.

## Hours

Tom, 2026-12-26: "Match Classic's hours". The choices, the clock times and the running day are those of the Classic place (`src/hours.ts`). The place opens in the slow day, which starts in the afternoon and passes an hour in a minute.

| Hour | People | Cars |
|---|---|---|
| Dawn | 411 | 37 |
| Morning rush | 1170 | 45 |
| Noon | 450 | 39 |
| Afternoon | 379 | 39 |
| Golden hour | 1014 | 44 |
| Dusk | 288 | 35 |
| Night | 36 | 6 |

The numbers are a guess, and stand in `src/broadway/busy.ts`. More than about 45 cars jam the corner. A phone shows half the people. The trains and the buses run as often at night as by day.

## Dusk

Tom, 2026-12-26: "Good, build the dusk". The hour is that of the Classic place, 19:36.
A lamp hangs over the road from each of the 39 posts of the city's own list. Slim lamps hang under the lower roofs, under the wing, in the halls, on the bridges and over the upper platforms and in the bus shelters, 129 in all. The shapes of the lamps and the places indoors are a guess from photographs.
The road north of the trench has 16 more on the city's own posts (Tom, 2026-12-27: "Lamps on the road"). They sink with the strip; their light on the rest of the block stays.
The lamps are the kit's (`shared/diorama/lamps.ts`), and so is their light: worked out once, with the shadows of the big parts, and bounced by the probes. A wet street mirrors their faces.
Most shops and about half of the other windows are lit. Each is one pane of the kit's tone `glow`: dark glass by day, and warm shapes in the dusk. It is flat. The city kit's rooms behind glass (`shared/megacity/near/rooms.js`) are true rooms, and far too big a shader for windows this small.
This place has less moonlight and stronger lamps than the kit (`daylight`: `moon` 0.06, `lamps` 2.2, `expose` 0.7), so that the lamps make pools of light. The windows' light is `blockskin`, `glow`.
The signals keep their colour in the longer exposure. The lamps burn in heavy cloud only when the hour is late.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | `detail` |
| Idle | The traffic runs until Slow TV sleeps. A hidden page stops |
| Reduced motion | A drag turns with no ease and no throw; the strip sinks at once; the trains, the cars, the buses and the people stand still |
| Start-up | Shell default. A build error or a failed module shows the fail line |
| Measured | 2026-12-26, a busy Mac, 841 by 910 pixels: a frame takes about 14 ms, of which the traced reflections take 5.5 ms and the trains' step 2 ms. With the cars, one forced frame takes about 12 ms at 834 by 846 points; not measured in a free run. With the buses, 20 forced frames took about 6.5 ms each at 1022 by 1369 pixels in the home view; the two numbers do not compare. With the people, about 9 ms, home view and corner. The people's step takes 0.3 ms. The rain adds about 2 ms to a forced frame of 28 ms at 1300 by 800 points |

## State and storage

| Key | Holds |
|---|---|
| `stimming.broadway.*` | This place's settings and Dev row values |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: streets, tracks, platforms, station outlines, bridges | Data | ODbL 1.0 | `CREDITS.md` |
| City of Vancouver open data: 1-metre contours, building footprints 2009, lamp posts, street trees | Data | Open Government Licence - Vancouver | `CREDITS.md` |
| Copernicus GLO-30 height map, tiles N49 W124 and N49 W123: the mountains' outlines | Data | Copernicus WorldDEM-30 licence, with credit | `CREDITS.md` |
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/broadway.test.mjs`: the trench has its measured size, the tracks lie on its floor and clear the platforms, the guideway clears the streets, each column stands on free ground, both bridges span the trench, no building stands in it, and everybody stands on a floor. The trains keep right, stop along their platforms, never jump, and open their doors only at a stop. The cars stay on their streets, stop at red, never touch, and use every way. The buses keep to their stops. The wires clear the buses and the guideway, and the poles reach them all along each way. People reach every floor, stay off the road, step out only at green, and meet no moving car. The trees stand off the road, the tracks and the buildings.

## Known issues

- The guideway's height and the spacing of its columns are guesses from photographs.
- The metro's height, floor and doors are taken from the older cars and from photographs. Only its length is published.
- Only the corner of Broadway and the Drive has lights. The two crossings at the north end of the bridge and the side streets have no cars and no lights yet.
- The seconds of the lights, and of the buses, are guesses. Nobody turns right at red, though the law here allows it.
- The market's car park ends at the block's edge. The real one goes on for about 40 m to the east.
- People walk through each other, as in Transit hub. Nobody uses the lift, and the upper stairs stand where escalators may be.
- The street is one tilted plane: it lies within 0.4 m of the city's contours in the middle case, and 2.8 m at worst.
- The buildings are from 2009, but for the health centre on Broadway. The block's edge cuts that house. The shop beside the new platform is cut back to make room for it.
- The shared sun rises on the wrong side of this map. The afternoon and the evening are right.
- The puddles' mirror lies in the slope of the street. Wet floors in the trench are lower, so they mirror only the sky.
- No cars, people or trolleybuses use the road north of the trench, and it has no trolley wires. Street View shows all of them there.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan and stages: `stimming-w4ls` |
| Plans | In the bean |
| Version | None |
