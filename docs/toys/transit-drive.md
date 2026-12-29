<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Transit hub, the Drive: one long street (`transit/src/drive/`)

A trial place in Transit hub ([transit.md](transit.md)). It opens at `?place=drive` only; the Place tray leaves it out.

## Idea

Commercial Drive from North Grandview Highway to William Street: 1,168 m, 120 m wide, 135 houses on the real hill. All five segments are built: every house on the Drive has its real front, and Grandview Park has its front half. The plan and its five segments stand in bean `stimming-swwu`; this strip is segment 0, `stimming-umts`.

## Rules

- What comes from the map comes from `bake/drive.py`. Never move a street or a house by hand.
- Height 0 is 28 m over the sea. The street is level across; the land beside it follows the city's contour lines.
- Every other size lives in `dims.ts`, in metres.
- No shop, operator or maker names.
- Each stage is one look by Tom.

## Direction

Tom, 2026-12-27: "I want the full stretch of the drive up until Grandview park -- big job -- we need to bean this -- and work in segments". "One long street". "Yes, build it grey".
Tom, 2026-12-27, on the flat strip: "real altimetry on the drive too pls so like hill inclines etc". On the city's files: "Yes, download them". On the hill: "Good, start segment 1". On its grey stage: "Good, build the traffic".
Tom, 2026-12-28, on the traffic: "Wanna start modelling the buildings segment per segment honestly."
Tom, 2026-12-28, on the view: "for the drive allow a control to flip sies of the street so i can see other side".
Tom, 2026-12-28, after the first look at the fronts: "lets inclue trees too and do another pass on the buildings ensure you save screenshot sso you dont have to agentically walk thru -- also car headlights!!"
Tom, 2026-12-28, after the second pass: "Good, start segment 2". After that one: "Good, start segment 3". Then: "Good, start segment 4", and "Good, start segment 5". On that one: "Looks good". On the next stage: "Street lamps". Then: "lets actually take a look at how the street lamps look incl the banenrs they have on them -- we also want the christamssy lights around the trees -- we will do a serious refining of the drive latr".
Tom, 2026-12-28, on the houses that sink: "actually make cuout come back - but i think we gotta restyle it toy wide -- for laeter" (`stimming-th6a`).

## Segment 1: to East 5th

The first 262 m are built finer (`stimming-cjs1`). `built.ts` holds what is read from above and from Street View; nothing is copied.
The corners are round, with a pavement along each side street. North Grandview Highway runs at its true angle, with a lane for cars, a path for bicycles and low blocks between them. The Drive has its middle line, its lane lines, the painted crossings and the lines where cars wait.
The houses have a low wall round a flat roof, or a pitched roof with the city's slope. The brick flats and the blue hall have their two heights. The low house at the highway has its car park on the roof, and the long market its awning.
The 19 houses on the Drive each have their own colours, windows, shops and awnings, after Street View of July 2024 (`scene/houses1.ts`, from the pieces in `scene/wall.ts`). No house has a name, a number or a logo. The houses behind them have no picture: they get plain walls in six colours. After dark, some of the windows are lit.
The reference pictures stand in `eastvan/bake/raw/drive/look/`, outside git. They are never published.

### Its trees

58 street trees stand at the city's places, with the city's heights and kinds, 30 of them on the Drive (`green.ts`, `scene/trees.ts`). Each on the Drive stands in a square of earth. There the crowns stay under 12.5 m high and 7.4 m wide, clear of the fronts and the wires. The walkers step aside for the trunks. The trees on the near side sink with the houses there.
Three car parks lie between and behind the houses. The one on the east side has a wire fence.
The map's houses lie about 1.4 m too far to the west here, against the city's outlines and the view from above. `bake/drive.py` moves them.

### Its traffic

About 98 cars and four trolleybuses drive in all, most of them round the four lanes of the whole street. In segment 1 they turn off to the right into North Grandview Highway, East 7th, 6th and 5th, and turn in to the right from East 7th, 6th and 5th. At East 6th they also cross the Drive (`turns.ts`).
The two corners that have lights on the map have them here: the highway and East 6th. The Drive has green for about 40 s and the side street for about 17 s. Nobody drives into a corner that they cannot leave. After dark the headlamps light the road (`V.beams`). Who comes from a side street stops at its line first, and waits for a gap.
The buses halt at the ten real stops of the map. Their poles run on wires over the whole street, between the city's own posts (`wires.ts`, on the shared `../trolley.ts`).
The seconds of the lights, the number of cars and who turns off are a guess.

## Segment 2: East 5th to East 2nd

The next 310 m (`stimming-ojhm`), with the same means. The 32 houses on the Drive each have their own front after Street View of July 2024, two of them of October 2020 (`scene/houses2.ts`).
Some of the map's houses stand 1.4 to 2.7 m too far from their place here. `bake/drive.py` moves them by rows (`MOVES`), against the city's outlines and the distances in Street View. Four houses take their outline or height from Street View (`DRAWN`): the car repair with its open yard, the cut corner at East 4th, the grey boards and the glass floor at East 2nd.
In this segment a house's height counts from the middle of its ground, as in the city's file. In segment 1 it counts from the lowest point.
East 4th meets the Drive at two places, 23 m apart. The two crossings there have painted ground in red, green and white. The triangles are our own pattern.
East 4th and East 3rd have lights. Cars turn off to the right and turn in at East 4th, 3rd and 2nd, and cross at East 3rd.
33 trees stand on the Drive here. The trees in the side streets are left out, to keep the shapes light. Seven trees have a box with a bush on each side, and people keep off the terraces and the boxes.

## Segment 3: East 2nd to Graveley Street

The next 210 m (`stimming-3ltz`), with the same means. The 20 houses on the Drive each have their own front after Street View of July 2024 (`scene/houses3.ts`). Where no picture of 2024 shows a part, one of 2009 to 2018 does: the corners at East 1st and the low house with the stone foot.
The shopping centre fills the whole block on the west side. `DRAWN` gives its outline, with a round corner at each end and a gate that stands back.
The heights come from the distances and the angles in Street View (`TOPS`), counted from the pavement. The rows south of East 1st move by 1.3 to 1.5 m (`MOVES`). North of it the real street is narrower than ours, so the east row keeps its place from the map.
East 1st is the wide crossing: 15 m, two lanes each way, lights with arms on all four sides, and four painted crossings. The triangles are our own pattern. Cars turn off and turn in to the right, and cross in both lanes. At Graveley they turn off and in.
22 trees stand on the Drive here, five of them between two boxes.

## Segment 4: Graveley to Kitchener Street

The next 180 m (`stimming-hgfn`), with the same means. The 22 houses on the Drive each have their own front after Street View of July and August 2024 (`scene/houses4.ts`). Four pictures of other years show the corners at Grant and Kitchener.
Two houses have two heights (`STEPS`): the plant shop, with a low roof before its brick house, and the long white house, whose upper floors stand back between two towers. The east row moves by 0.5 to 0.6 m, and the white house by about 2 m.
Grant meets the Drive at two places, 12 m apart, and one pair of lights rules both. One of its crossings lies at an angle. Kitchener comes from the east only. West of the Drive it is a square for people on foot, as on the map.
Cars turn off and turn in to the right at Grant and at Kitchener. With this many side ways, more cars must turn off: `LEAVE` in `traffic.ts` raises the shares.
20 trees stand on the Drive here, six of them between two boxes. The yellow restaurant has a flag and banners in green, white and red.

## Segment 5: Kitchener to William Street, with Grandview Park

The last 220 m (`stimming-ha4l`), with the same means. The 15 houses on the Drive each have their own front after Street View of August 2024 to December 2026 (`scene/houses5.ts`). The two corners at William also use pictures of October 2020.
Two houses have two heights: the dark flats at Charles, whose upper floors stand back between bays, and the orange house with its roof terrace. The corner east of William is cut where the strip ends (`DRAWN`).
Charles has lights and two crossings with painted ground. Cars turn off, turn in and cross there. At William they turn off and in, with no lights.
23 trees stand on the Drive here, two of them between two boxes.

### Grandview Park

The park runs from Charles to William, and here 48 m back from its pavement: the strip ends there. The real park goes on for 75 m more, with a playground, a place for water play and a court. Those are left out.
`park.ts` holds the plan, and `scene/park.ts` builds it. From the map: the memorial, the hut, the shelter, the hire bicycles and most of the paths. From above and from Street View: the paving, the low walls in a ring, the earth under the big trees, tables, benches, bins, bushes and the flag.
Its 26 trees are the city's, with their heights. Those at the two side streets move behind the pavement. West of Kitchener and at Charles and William the trees of the side streets stand too, because the park shows them.
The five red parasols stand at the kerb across the street. In reality they stand on a deck on the road.

## Street lamps

246 lamps burn after dark (`stimming-fzrz`). `lamps.ts` holds their places, and `scene/lamps.ts` builds them with the kit's lamps. They stand on the city's own poles.
Each of the 88 poles of the Drive has two, as in Street View: one on a swept arm 9.9 m over the road, and a bell with pale glass 3.1 m over the pavement. At the corners the masts of the lights hold them.
62 more hang on the poles beside the side streets and in the lanes. The city's file has some of these on a road, in a house or in a tree here, so each pole moves to the nearest free place, up to 6 m away. The lanes have wooden poles.
Eight low round lamps stand in the park, on the square at Kitchener and at the highway. The places are the city's; their shape is a guess.
The light is worked out once, on the kit's coarse grid, and the houses throw shadows in it.

### Banners and small lights

Two banners hang on each pole of the Drive, one over the road and one over the pavement (`stimming-whyd`). They have two sets of colours, as in Street View: violet, white and red, and between East 4th and Charles red, cream and green. The patterns are our own, with no words and no marks (Tom, 2026-12-28: "Keep the patterns"). Where the colours change is read from a few pictures. The poles there also have three bands of tape, and those near Charles a basket of flowers.
Strings of small lights lie round the trunks of the 126 trees on the Drive, up to the fork (`lights.ts`). White balls of lights hang in 22 of them, as in the pictures of December 2026; in which trees is a guess. The bulbs glow, but throw no light on the street.

## Controls

| Gesture | Does |
|---|---|
| Drag | Travels along the street, and tilts |
| Shift and drag, or two fingers | Turns the view |
| Wheel, pinch | Zooms in at the pointer, or out. A wheel to the side travels |
| Other side, or O | Goes to the other side of the street, at the same place. A close view looks at what stands across. Again: back |
| Keys | Left and right travel, with Shift they turn. Up and down tilt, + and − zoom, Home goes back |

## Render pipeline

As Transit hub. What runs over the whole street, and what follows the view:

| Part | Where |
|---|---|
| Streets, houses, traffic | Whole street |
| The field of the big boxes | Whole street, cells of 0.8 m. It casts the houses' shadows at every level of detail (`uFar`) |
| The soft light and the lamps' light | Whole street, cells of 1.5 m |
| The bounced light | Whole street, one probe each 10 m along, 8 m across and 4 m up |
| The shadow map: cars, people, curbs | Follows the view (`WORLD.follow`), by whole texels |
| The walkers | Move on the whole street; only those near the view are drawn |

A drag on this place travels, because `makeView` has a `rail`. That view works as if the street lay level; `climb()` in `view.ts` lifts the camera by the street's height, and moves a close view over to its side after `cross()`.
A row of houses that sinks leaves its level floors (`floors()` in `scene/land.ts`).

## Measured

2026-12-27, a busy Mac, 1300 by 800 pixels. A forced frame waits for the graphics card.

| | High | Medium | Low |
|---|---|---|---|
| Along the street, dry | 35 ms | 16 ms | 13 ms |
| Along the street, rain | 47 ms | 25 ms | |
| Commercial–Broadway, for comparison | 49 ms | 29 ms | 22 ms |

- A free run at Medium, dry: 60 frames a second in the middle, 28 ms for the slowest twentieth.
- With the hill, the same day: a free run at Medium had 9 ms in the middle and 56 ms for the slowest twentieth. The Mac was busy, so the two runs do not compare.
- All scripts of the page: 1.9 MB, unpacked.
- First picture: 1.3 to 3.6 s when the browser has the shaders, 22 to 29 s on the first visits.
- Shapes of the grey strip: 8 MB, 0.2 million triangles. The Commercial–Broadway block has 146 MB and 1.5 million.

## Known issues

- In full detail the street would take about 230 MB of shapes, most of it trees. Packed, with trees as copies, about 25 to 30 MB. The steps stand in `stimming-swwu`; none of them is built. The whole strip has 147 MB and 1.22 million triangles, 13 MB of it the trees of the park.
- The page opens later with the lamps: 41 s to the first picture against 33 s without, on a busy Mac on 2026-12-28. When the browser has the shaders it takes 3.5 s (one load, three.js 0.187). The kit asks every lamp for every cell of its grid (`stimming-l6t2`).
- In rain the puddles mirror nothing: the kit's mirror lies in one plane, and the street is a hill. The rain falls and the ground gets wet as before.
- The trench's bank in the south-west corner is left out.
- A narrow gap between two houses is black: no probe of the bounced light stands in it.
- 5 of the 135 houses have a guessed height. Most of the others are from 2009.
- People and vehicles throw no shadows in the light of the lamps: the kit's tables for that are too small for a street this long (`stimming-l6t2`).
- The side streets have trees in segment 1 and round the park only. `map.ts` holds the others.
- The terraces on the road, at 225, 525, 535, 617, 720, 795, 920, 980 and 1,115 m, and the bus shelters are left out, but for the one at the park. Their lane carries traffic here.
- A page lost the graphics card once on 2026-12-28, in a hidden pane at 1400 by 800, with other programs at full load. It did not come back in the next run.
- Cars turn to the right only. Nobody turns left from the Drive, and nobody comes out of the highway.
- People do not cross the Drive yet, and nobody gets on or off a bus. The stops have a sign. Nobody sits or walks in the park.
- The posts stand 8.3 m from the middle or more. From about 640 m on the real street is narrower.
- The kerbs have no ramps, and the lanes behind the shops no fences or garden walls.

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| OpenStreetMap contributors: streets, lanes, houses | Data | ODbL 1.0 | `CREDITS.md` |
| City of Vancouver open data: 1-metre contours, house heights of 2009, street trees | Data | Open Government Licence - Vancouver | `CREDITS.md` |

## Tests

`tests/drive.test.mjs`: the hill lies within 0.5 m of the contour lines and has no step, each house stands on its land, the cross streets lie in order, no house stands on the Drive, the pavements stop at the cross streets, the traffic runs for ten minutes with no touch, nobody passes a red light, every way is used and the buses halt at their stops, the wires follow the hill, the corners and car parks keep off the houses, each house on the Drive has one look and a front that faces the street, cars keep right, the view crosses the street and comes back, the trees keep off houses, posts and side streets, nobody walks through a trunk, a terrace, a parasol or a box with a bush, nothing in the park stands on a path or in the hut, each pole with a lamp stands off the roads, the houses and the trees, the banners keep out of the lanes, the strings of lights lie round their trunks, and the walkers keep out of the houses. `tests/diorama.test.mjs`: the rail's drag, and the shadows that follow by whole texels.

## History

| | |
|---|---|
| Epic | `stimming-1j4f`; plan: `stimming-swwu`; this strip: `stimming-umts` |
| Version | None |
