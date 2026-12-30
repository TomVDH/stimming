<!--
Toy doc. Rules: docs/plans/toy-docs.md. Prose: ASD-STE100, double density. No em dashes.
-->

# Robot car park (`carpark/`)

<!-- gen:identity -->
| | |
|---|---|
| Dutch | None yet |
| Motto | None yet |
| Shelf | Main, number 115 |
| Stage | Beta |
| Series | Infrastructure and traffic |
| Accent | `oklch(0.80 0.15 95)`, safety yellow |
| Sound | No |
| Legacy build | No (Classic builds are gone, 2026-11-30) |
| Signed off | No |
<!-- /gen:identity -->

## Idea

Idea 381, group E. Bean `stimming-i9j0`. Plan: [carpark.md](../plans/carpark.md).
The page holds one of twelve garages, and the bar picks it: the Tower, the Shaft, the Silo, the Screw, the Barge, the Paternoster, the Carousel, the Library, the Field, the Autostacker, the Pencil towers or the Sky garage (Tom, 2026-12-23: "keep going on the other garage designs"). More come one at a time: [carpark-models.md](../plans/carpark-models.md).

**Tower.** A cutaway of a robot parking tower, 10 bays wide, 8 floors high and 4 rows deep (Tom, 2026-12-23: "taller and wider pls"). Up to 260 cars stand side on, on steel pallets, with a few gaps.
It is a drive-through (Tom, 2026-12-24: "how do we engineer a way where several ars can enter"; "Build drive-through"). Each row has its own way out at the left end and its own way in at the right end, so four cars can leave and four can come in at one time. Cars drive in and out nose first, and there is no turntable.
Tap a car. The pallets of its row shuffle like a slide puzzle until the car stands at the row's way out. The door rolls up and the car drives straight off. At the same moment the next car drives onto the empty pallet at the other end. The pallet that the first car left then runs back along the ground floor to the way in.
Tap a car in another row, and that row starts at once. In the same row, two taps wait.
Rush hour (Tom, 2026-12-24: "start rush hour") calls four more cars to each way in, and the camera moves back to show the four lines. Each row then fetches a car for each one. A car that comes in during the rush stays. While a row changes its car, it brings the two cars that leave next close to its way out, with their lamps on. A new press fills the lines again. It ends when the lines are empty.

**Shaft.** A cutaway of a city street with two round parking shafts under it, 14 levels deep, with up to 100 cars. The real one is in Nanjing. One lift runs in the middle of each shaft, with two cars on each side of it on every level.
Tap a car. The lift goes to its level, takes the pallet and brings it up to a glass cabin on the street. An inner car blocks the outer one behind it, so the lift first moves the inner car to the nearest free place. The new car goes to the free place nearest to the street. The two shafts work on their own, each with its own door and barrier.

**Silo.** A cutaway of a round glass tower, 16 levels high, with up to 160 cars. The real ones are the car towers in Wolfsburg. The cars stand in a ring round one lift, like slices of a cake, with their noses to the glass. The front five slices are cut away.
Tap a car. The lift rises and turns to it at the same time, takes the pallet and leaves it at one of two doors, on opposite sides of the tower. While the car changes there, the lift does another trip. The trip that starts nearest to the lift comes first: a tap, or a new car that waits at a door. A new car goes to the free cell with the least travel.

**Screw.** A round tower built like a giant screw, half in the ground, with 128 cars. It comes from a 1960s patent; none was built that we know of. Two ramps wind round one core. The whole tower turns on a fixed thread, so it climbs out of its pit or sinks into it. Each car follows the thread, and never leaves its place on the ramp.
Tap a car. The tower turns until the car stands at its door. Each ramp has its own door, on opposite sides. Two cars across the tower from each other reach the two doors in one stop, so they leave together. With two taps, the stop with the shortest turn comes first.

**Barge.** A floating car park between two quays, cut open along its length, 8 bays long, 7 levels high and 2 rows deep, with about 100 pallets. It is an idea; Gothenburg had a floating car park from 1991, without robots. Each quay has its own door and street, and a ramp joins it to the hull.
Every car that moves tilts the hull. Tap a car. One crane brings it to the door of its half. The other crane takes a second car and moves it the other way, as a counterweight. Pumps move water between two tanks for the rest. The car leaves only when the hull lies level. Two taps in different halves go together, and the two cars balance each other. A car that only comes in or only leaves is alone on the ramps.

**Paternoster.** Four tall loops of cabins side by side, 26 cabins and one car each, 104 cars in all. It comes from the parking machine of Chicago in 1932; small ones are common today.
Tap a car. All the cabins of its loop turn the short way round, until the car is at the bottom. It drives out at the front, and then the next car drives in at the back. Each loop has its own drive and its own two doors, so four cars can go at one time. With two taps on one loop, the nearer car comes first.

**Carousel.** A round open pit with three levels, 61 cars on each and 183 in all. It comes from a type of the 1970s; one still runs under a station in Tokyo. On each level three rings of cars lie round one lift. The two inner rings each have one free cell, with yellow lines.
Tap a car. The rings of its level turn until the car and the gaps stand in one line, like the wheels of a safe. The pallet slides along that line to the lift. The lift goes up through the hole in the bridge and turns on the way. The car drives out on the left, and then the next car drives in on the right. The new car goes back into the same cell.
While the lift is busy, the rings of the next car already line up, if it stands on another level. The columns stand between the rings, so no line forms there. Of two good lines, the one at the open front wins. A fetch takes 36 to 69 s, and Slow TV brings about 55 cars an hour. The heaviest load on a ring sets its speed.

**Under the library.** A wide hall under a plaza, with a public library on it (Tom, 2026-12-24: "Start Under the library"). It comes from the harbour library of Aarhus, in use since 2015. Three levels hold 130 pallets, and 13 bays stay free. The ground is cut in steps, so each level shows an aisle.
Tap a car. A flat robot drives under it, lifts the pallet and brings it to one of three lifts. The robot rides up with it. The car drives out on the left, and the next car drives in on the right. The robot takes the new car down to a free bay and rests under it. A pallet never changes its level.
Eight robots work at one time: two, three and three on a level. With no pallet a robot drives under the parked cars; with one it needs a lane. Each way is planned to the end before the robot starts, so two robots never meet. A robot waits for a lift in its bay, not in the aisle. A car reaches its way out in about 31 s, and 54 s at most. Slow TV brings about 145 cars an hour and takes as many out.

**Robot valet field.** An open car park at an airport, at night (Tom, 2026-12-24: "Start the valet field"). It comes from the valet robots of Lyon airport, in use since 2018. Cars stand bumper to bumper, six to a row, on 84 places in 14 rows. A row opens at both ends. Nine places stay free in a full field.
Tap a car. The cars in front of it move to other rows first, then it goes to one of three cabins on the left and drives out. A new car comes in at a cabin on the right. Its driver leaves, and robots take it to a row.
There are no pallets. Robots work in pairs, one under each axle, and two bars on each one hold a tyre and lift it. Six pairs work at one time, and they go home to their chargers at the front. With no car a pair drives under the parked ones.
Each car has a flight home. A new car does not stand in front of one with an earlier flight, if there is a choice, and Slow TV takes the early ones first. A car is out in about 36 s, and 73 s at most. Slow TV takes about 150 cars an hour out.

**Autostacker.** A car park of 1961, cut open along its length: eight floors with 96 bays, over a workshop, a relay room and a shop (Tom, 2026-12-24: "Start the Autostacker"). It comes from the one in Woolwich, London, with 256 spaces; that one never worked well, and it closed within months. The front half of the building is cut away.
Tap a car. Belts roll it into the aisle and onto one of four lifts. The lift goes down to the street, and one long line of belts takes the car to the way out on the left. New cars come in on the right, on the same line and the same lifts. There are no pallets.
The belts jam, as they did in Woolwich. About one run in twenty stops halfway. The car stands askew and shakes, and a red lamp blinks over it. Tap the car to free it. With no tap the belt frees itself after 25 s, and after 9 s in Slow TV. Dev sets how often it jams.
A car is out in about 45 s, and 67 s at most with no jam. Slow TV takes about 135 cars an hour out.

**Pencil towers.** Three slim towers of 11, 14 and 9 floors in the gaps between small houses, on a street in Japan at night (Tom, 2026-12-24: "Start the Pencil tower"). Towers like these are common there. On each floor one car stands on each side of the lift: 62 pallets, and two free places in each tower.
Tap a car. The lift brings it down, and it drives out at the front. The next car drives in at the back, from the other street, so no car turns. The three towers work on their own.
The lift takes the new car up on the way to the next one, so one trip does two jobs. Real lifts of this kind also run faster with a light car. A car is out in about 22 s, and 46 s at most. Slow TV takes about 165 cars an hour out.

**Sky garage.** A glass tower with 22 flats on 11 floors, at night (Tom, 2026-12-24: "Start the Sky garage"). It comes from a tower in Singapore. Each flat has a glass room for its car, beside the living room, so the owner can look at the car from the sofa.
Tap a car. It goes down in a glass lift at the side, and the deck turns it on the way. At the same moment its owner walks to the lift for people in the middle, rides down and walks through the lobby. The car waits until its owner is there, then it drives out at the front. The next car comes in at the back, and the car and its driver go up at the same time: who is home first?
A flat is dark while its owner is away. The two sides work on their own. A car is out in about 31 s, and 41 s at most. Slow TV takes about 85 cars an hour out.

## Rules

- Each load and each `Reset` picks how full the garage is: empty, about a fifth, about half, about four fifths, or full, and never the same twice in a row (Tom, 2026-12-24: "all garages start in various states of full ness -- truly from empty to half to extremely full"). `?full=0.5` sets the first one.
- Tap an empty pallet, and it takes the next car in; no car leaves. In the Tower that pallet goes to the way in of its row first. In Slow TV most cars come or go on their own: four fetches in ten only bring a car in, and four in ten only take one out (Tom, 2026-12-24: "its not when one comes in one must go out -- unless full of course"). Only a full garage swaps one car for another half of the time. So the fullness drifts.
- Big parts move slowly and heavily. Each move eases in and out, with a pause between moves. A pallet that goes on in a straight line does not stop at each slot: it keeps one speed to the end (Tom, 2026-12-23: "smoothen it").
- Every garage has the same modes and rules (Tom, 2026-12-24: "ensure all have a rush hour mdoe pls -- feature and mode parity -- same for lighting and grahpics and eelavtor and pad speed rules"): Fetch, Rush hour, Slow TV, Physics, the same lamps, haze and Film, and one rule for lamps that sleep (`src/sense.ts`: a fifth is on at rest, a woken lamp stays on for 20 s). Only the Tower has a cutaway, because its rows hide each other.
- Rush hour: four cars come to each way in, and the view opens to show the lines. The garage takes the next car as soon as a lift is free. Four cars in ten go to an empty pallet, while there is one, and the rest swap with a car that stood there before the rush. `src/rush.ts` gives this to each garage; the Tower has its own, which also brings the next cars close to the doors.
- A car lift goes at 1.5 m/s and a pad at 0.9 m/s with a van, in every garage that has them (`ELEVATOR` and `PAD` in `src/pace.ts`). The Tower has times for its moves instead, and its pads go faster.
- Each load has its own speed, on a lift, on a crane and on a pallet that slides (Tom, 2026-12-24: "empty panels also travel at 2x speed -- not just elevators -- cars travel at 1.3x speed when loaded on panel and elevator -- vans at 1x speed"). No car is 2x, a car is 1.3x and a van is 1x. `paceOf` in `src/lot.ts` picks the speed and `src/pace.ts` holds the three numbers. The speeds in the Dev sheet are the 1x speeds. The Screw turns with all its cars, so it keeps one speed, and so does a Barge crane that holds the balance. A chain of the Paternoster carries its whole loop, so the heaviest load in the loop sets the speed.
- Each planner stays pure, with its own test: `src/tower/tower.ts`, `src/shaft/lift.ts`, `src/silo/lift.ts`, `src/screw/turn.ts`, `src/paternoster/loop.ts`, `src/carousel/rings.ts`, `src/traffic.ts` for the robots of the Library and the Field, `src/field/yard.ts`, `src/stacker/belts.ts`, `src/pencil/lift.ts`, `src/sky/lift.ts` with `src/sky/people.ts`, and `src/barge/crane.ts` with `src/barge/balance.ts`.
- The kit (`src/`, `src/scene/`, `src/ui/`) knows no garage. A garage folder gives it three things through `src/site.ts`: its numbers, its light and its parts. The numbers load first.
- In a shaft, a free outer place always has a free inner one beside it, so no hole gets lost.
- Cars and springs come from `shared/vehicles/`, through the typed `src/scene/carkit.js`. An extension goes in the module, with its own bean.
- Every part of a car model is one instanced mesh. The paint and the lamps are instance attributes, and all the models share one material for each finish. The lamps' light comes from the shared rig (`rigCar`'s `lamps`), with the toy's own colours. A parked car over 40 m from the camera shows the simple model (`far: true`); a car on the street always shows the fine one.
- The street starts empty. The next car of each door drives in within 9 seconds, each at its own moment, and the cars of a line come with uneven gaps (Tom, 2026-12-24: "cars dont always line up full at init -- they drive in organically").
- The camera can go with a car, in every garage (`src/ride.ts`): beside it (Tom, 2026-12-23: "a rare track cam from side view"), or in its driver's seat ("an even rare FPV mode where we are in the drivers seat as we shift thru"). Slow TV starts a ride about once a minute, the first one after 12 s, and a third of them are in the seat (Tom, 2026-12-24: "where is my fpv camera and specal slow tv cams"). The V key and Settings, Camera give a view that goes with each car. A ride ends when the car stands for 7 s or is gone, or when a hand turns or zooms the view. Reduced motion starts none.
- The driver's seat shows the inside of the car: the dash, the wheel and the roof lining (`makeCabin` in `shared/vehicles/car.ts`). The painted body shows only from outside, so the camera looks out through it.
- A tap meets a hidden box per car, not the fine mesh.
- The camera's point of view is a set of Dev rows (`?dev`). The Tower's default bearing is -28, so that the ways out and the waiting cars both show.
- A drag turns the tower all the way round, with a soft stop (Tom, 2026-12-23: "Two rows, drag to turn"). The shafts, the Screw, the Barge, the Carousel, the Library and the Autostacker turn 65 degrees to each side, because the ground is open only at the cut. The Silo, the Paternoster, the Field, the Pencil towers and the Sky garage turn all the way round. The whole tower stays in the picture at every bearing.

## Direction

The cars are real, all from the shared module: hatchbacks, sedans, SUVs, small hatchbacks, estates, two electric cars and a few small vans, with street paints (Tom, 2026-12-24: "bring robot car park to use the shared cars"). The paints are the module's one list of 19, `CAR_PAINTS`; a common paint comes up more often (Tom, 2026-12-27: "Yes, car park colours"). On every page one car is the close-up green sedan (`rareCar()`; Tom, 2026-12-27: "lets make my car shopw up 1x always vs 3 / 10"). When it leaves, the next car that drives in is the rare one. A pickup is longer than a pallet, so none comes in. The wheels roll as a car drives out or backs in. The body stands on four springs: it squats, dips, sways and bounces a little on the street and on the moving pallets, then settles (Tom, 2026-12-23: "elementary suspension physics"). The lean is baked: one kept track for each move and car kind. Physics is a mode in Settings that runs the springs live (Tom, 2026-12-23: "allow for a physics mode too"). The frame is painted steel: H columns, I beams, bare rails, a little rust. Both long faces are open: there is no back wall, and four cars stand one behind another. Worn lift chains run on the columns, on both sides of each row, two to a column, one for each bay beside it; dull yellow guards hold their ends. A bay's chains run in step with its lift and stand still otherwise. The pallets are zinc-grey steel trays with ribbed wheel tracks. Dull yellow arms slide out to the chains for a lift and back in after it. The floor, end walls, roof and street are worn grey concrete: a slab a bay, cast wall panels with tie holes, open joints between pours. Four doors stand side by side in the left wall and four in the right one, one for each row. Each is a steel roller shutter with a drum box, a dull yellow foot and a small signal: green while a car may drive, else red. A straight lane leads to each door, between slim pale islands, with a worn arrow. One car always waits in each in lane with its headlights on, at its own short striped barrier. The Shaft, the Silo, the Screw and the Barge keep their turntables; the Paternoster has straight lanes too, out at the front and in at the back. Each car on the street has two dipped beams and red tail lamps, which go off by day. The tail lamps burn low; the stop lamps are brighter, and show by day too. They are on while a car slows or stands on its own wheels. A car blinks amber to the side of the bend ahead, at a turntable's lanes only, and only while it moves (Tom, 2026-12-27: "Yes, car park lamps"). A car on a pallet shows no stop lamps. The close-up sedan has its own lamps from the module: tail lamps with a bulb in each bowl, stop lamps with the third brake light, and indicators in the bumper and in the pale strip at the rear (Tom, 2026-12-28: "Yes, my car's lamps"). Its headlamps keep the toy's light.
With no touch for 20 s, Slow TV starts and the garage works by itself: random cars, often several at one time, with short random pauses (Tom, 2026-12-23: "the garage operates continously randomly and autonomously"). A touch gives it back: the cars on their way finish, and no new one starts. After 10 minutes it goes to sleep. With reduced motion the garage does not start by itself. It is night. One warm strip lamp a bay hangs at a beam on each floor of each row and lights the cars. Rows share a lit beam line in pairs, so the light has no step between rows. The lamps work like motion sensors (Tom, 2026-12-23: "Build sensor lamps"). At rest about 1 in 12 is on, with those at the doors. The boxes round the car under the pointer wake, and a turn of the tower wakes the bays that it passes. 20 s after the last touch they go off bay by bay, the ways out last. When a shuffle starts, the lamps go off and the light goes with the chosen car to the exit; a box behind it goes off after 2 s. The boxes that hide the chosen car from the camera fade out, and come back behind it, so a car in the back row shows all the way (Tom, 2026-12-23: "graceful cutaway view"). The steel frame stays. From the side, where the end wall hides the rows, no box fades. The street gets only weak moonlight. An amber beacon on the front way out turns while the tower, the door or a car moves: one turn in 2 s. Its beam sweeps the street and the left wall, then fades out. A light haze hangs in the air: it glows softly round the lamps and shows the beacon's beam. It drifts slowly while the tower moves.
The Shaft shows the ground cut flat, with its layers: brown fill, ochre clay, gravel with pale stones, grey clay and dark rock. Each shaft is a concrete ring with a ledge at each level and painted steel racks. The lift is a platform on four guide rails, with ropes and a counterweight that goes the other way; it runs at 1.6 m/s. The cars leave away from the camera, down a street with trees and no parked cars. Two lamps a level hang beside the lift, and about 1 in 6 is on at rest. While a lift works, the lamps of its shaft are off, and the light goes up and down with it.
The Silo has two rings of painted steel columns with bare rails for each pallet, a concrete edge at each level, and glass on thin steel posts. The mast in the middle turns as a whole; the platform hangs on one side of it, and the counterweight runs on the other. The lift runs at 2 m/s and turns 15 degrees a second. It stands on a round plaza with a few trees, and each door has its own street. Each cell has one lamp, and about 1 in 5 is on at rest. As you walk round, the bays that look at you light up. While a trip runs, only its cell is on, and the lift carries its own lamp up and down.
The Screw stands in a round concrete pit, cut open at the front through the same soil layers. Its ramps are painted steel with a dull yellow flange, on a core of 16 columns. A yellow ring of rollers under the street, the nut, carries the flange. The tower turns 15 degrees a second, so a full trip from top to bottom takes about 100 seconds. Each cell has one lamp that turns with the tower, and about 1 in 5 is on at rest. While the tower works, only the lamps of the asked cars are on, with a ring lamp at the nut and one at the foot of the thread.
The Barge is a dark blue steel hull with a red bottom, two dull yellow cranes on rails, and ballast tanks with a pump room under the floor. The quays show the soil layers, with fenders, bollards, ropes and trees. The ramps and ropes follow the hull. The water comes from the shared water module: short, quiet waves with weak moonlight, and a teal face at the cut. The tilt is far larger than on a real hull, so that it shows: 0.03 degrees a tonne-metre, with one swing in 7 seconds. Each bay has one lamp a level. While the cranes work, only the lamps at them and at the asked cars are on. The lamp in the tanks is brighter while the pumps run.
The Paternoster is an open frame of painted steel, 38 m high. Each cabin is a light cage on a pallet; it hangs on two pins and always stays level. A dull yellow arm holds each pin on its chain, and swings round softly at the two ends of the loop. The chains run over yellow wheels with 26 teeth, a motor sits on the lower shaft of each loop, and a rail guides the pins. The chains run at 0.75 m/s with a van. All cars look out of the front. Each cabin has its own lamp that rides with it, and about 1 in 4 is on at rest. While a loop works, only the lamps of its asked cars are on; the other loops stay as they are.
The Carousel's rings are steel frames on wheels, with dark plates between the cars. They run on round tracks, on beams from the pit's wall to the columns. A dull yellow motor drives each ring. The lift is a round disc on a ram of three tubes, with a hoop over the car for its lamp. The lamps are arcs over the middle of each ring. They hang still, so the light runs along with a car as its ring turns. At work only the arcs over the asked cars are on, and the lift's lamp.
The Library's hall is cast concrete, with a column where four bays meet and four short stands under each pallet. Worn paint parts the lanes from the bays. The robots are dark trays with dull yellow ends and a lifting plate. A tube hangs over each bay, on rails that go on over the open steps. At work only the tubes over the asked cars and round the robots are on. The library stands on columns over the two back roads: two storeys of glass, wood shelves, books and reading tables, lit all night.
The Field is worn asphalt with painted places. Its lamps hang in steel shades on nine wires between masts, each over two rows. At work only the lamps over the cars and robots that move are on. The robots show an amber line at work and a green one on the charger. Behind the fence lie a taxiway with blue lamps and the control tower with its lit cab.
The Autostacker has pale floors, mint end walls and a brick base. Two dark belts lie across each bay, one under each axle, and their ribs roll with the car. Each lift is a steel hoop on four rails, with cables to a machine room on the roof. The lamps of the relay cabinets flicker while the machine works. Two old petrol pumps stand in front. At work only the tubes over the cars that move are on.
The Pencil towers are steel frames with pale ribbed panels at the back and on the right; the front and the left side are cut open. Each lift is a yellow frame with its own lamp, on ropes with a counterweight. The houses have tiled gable roofs, wood or plaster walls, balconies and a few lit windows. A drinks machine glows beside the shop, and wires hang between concrete poles.
The Sky garage has pale slabs, tall glass and a plaster wall at the back. Each living room has a sofa, a table, a kitchen, a picture and often a plant. The owners are small figures with a coat, a head and two legs that swing as they walk. Each car lift is a round deck on a square frame, in a glass shaft. Low hedges stand in front of the lobby.
Film is a Look in Settings: 30 frames a second, a light blend, a shutter blur on a turn, grain, colour split and halation (Tom, 2026-12-23: "lets bring film mode ... on here as well (shared fx)"). The intro always plays in Film. Lively is the default after it.

## Controls

<!-- gen:bar -->
Bar: Signal Stim (`docs/reference/bar.md`), one `bar` spec to `initPage`.

| Group | Holds |
|---|---|
| Choice | Garage: Tower, Shaft, Silo, Screw, Barge, Paternoster, Carousel or Library. A new pick loads the page again, with no intro. The old garage goes dim, and the new one fades in over it (Tom, 2026-12-24: "ensure more graceful loading between parking types") |
| Actions | `Fetch` (F): fetch a random car; in an empty garage a car comes in. `Rush hour` (H): a line of cars at each way in. `Reset` (R): a new garage, emptier or fuller |
| Slider | None |
| How to play | Click a car, drag, left and right arrows, scroll or pinch, + and −, Home, F, H, V, R |
| Settings | Camera: Garage, Beside the car or Driver's seat. Suspension: Baked or Physics. Performance: Look, Lively or Film. Quality and Reset |
| Dev (`?dev`) | Tower only: slide, lift and pause times; cutaway fade, opening width and height. Shaft only: lift and pallet speed and pull, pause. Silo only: the same, the lift's turn, and the lamp on the lift. Screw only: turn speed and pull, pause, and the ring lamps. Barge only: crane, lift, pallet and counterweight speeds, pauses, tilt, pumps, swing, the tank lamp, and the shared Water rows. Paternoster only: chain speed and pull, pause. Carousel only: ring, lift, turn and pallet speed and pull, pause, and the lamp on the lift. Library only: robot and lift speed and pull, pauses, the time to lift a pallet, the light in the library, and the lamps over the lifts. Field only: robot speed and pull, the time to take hold of a car, the pause at a corner, the field lamps, and the lamps in the cabins. Autostacker only: belt and lift speed and pull, the pause between two belts, how often a belt jams, and the light in the rooms. Pencil towers only: lift and pallet speed and pull, pause. Sky garage only: the speed and pull of both kinds of lift and of a pallet, pause, walk, living rooms lit, and the light in the living rooms and the lobby. Lamp sensors: lamps on at rest, the time that woken lamps and those behind the car or the lift stay on. Street: door, barrier and drive in times; with a turntable, also drive out, back in and its speed. Suspension: spring rate, dampers, centre of mass. Steel: paint brightness, rust chips, reflections. Concrete: brightness, stains and wear, relief. Light: lamps, lamp bounce, lamp fade, beacon, beacon turn, headlights, key, sky fill, car reflections. Daytime: hour. Haze: light, drift, and the shared Rushing fog rows. Picture: exposure. Lens and Film: the shared rows. Slow TV: the shared rows. Camera: bearing, distance, height, look along, look at height, lens, fit width |
<!-- /gen:bar -->

| Gesture | Does |
|---|---|
| Point (mouse) | A car: the lamps round it come on |
| Click or tap | A car: fetch it. A tap goes past a car that the cutaway hides. A second tap joins the run, for the other door, until the doors start to open. Then up to two taps wait. In the Shaft, up to two taps wait for each lift. In the Silo, the Screw, the Barge and the Carousel, up to two taps wait. In the Paternoster, up to two taps wait for each loop. In the Library a tap starts a robot at once, and up to two taps wait when all the robots of a level work. On the Field the robots work on up to four cars at one time, and two more taps wait. In the Pencil towers, the Autostacker and the Sky garage up to two taps wait for each car lift, and in the Autostacker a tap on a jammed car frees it |
| Drag | Turns the garage: the stage width is half a turn. A release throws it on a little |
| Scroll or pinch | Zooms towards the pointer, up to six times closer (Tom, 2026-12-24: "allow the user to zoom in a bit more"). Going out, the view returns to the whole garage |
| Keys | Enter or F: fetch a random car. Left and right arrows: turn 30 degrees. + and −: zoom. Home: the whole front again. H: rush hour. V: ride along, beside the car or in the driver's seat. R: a new garage |
| Wheel, pinch, tilt | Nothing |

## Renderer and libraries

<!-- gen:stack -->
| | |
|---|---|
| Stack type | Scene |
| Tier | three.js 0.186.1 on `WebGPURenderer`; its WebGL2 backend where WebGPU is missing |
| Libraries | three |
| Importmap | Word for word |
<!-- /gen:stack -->

A lit garage with depth and a camera that turns round it is a Scene; a few hundred pallets need no GPU sim.

## Shared modules

<!-- gen:shared -->
| Module | Imports |
|---|---|
| `shared/stim.js` | `initPage`, `onReducedChange`, `pageReady`, `reduced`, `stage`, `whenVisible` |
| `shared/detail.js` | `detail`: the pixel ratio and the slow-frame steps |
| `shared/intro.js` | `intro` |
| `shared/backend.js` | `startRenderer`: WebGPU, else WebGL2. `?gl` and `?gpu` force one |
| `shared/vehicles/rig-tsl.ts` | `rigCar`: the rig as node materials. `capped`: the car sides that three.js 0.170 cuts |
| `shared/vehicles/car.ts` | `CARS`, `makeCar` with `rig: true` and `far`, `swayMatrix` |
| `shared/vehicles/springs.ts` | `bakeRide`, `addTrack`: the baked lean. `makeRide`, `stepRide`: the live springs. `SPRINGS`, `stillSway` |
| `shared/slowtv.js` | `slowTV`: when the garage works by itself, and when it sleeps |
| `shared/daytime.js` | `dayAt`: the moon or sun colour and level, and when the lamps are on |
| `shared/devrows.js` | `moduleRows`, `readRows`: the Daytime hour row and the Rushing fog rows |
| `shared/fogvolume.js`, `shared/fogvolume-tsl.ts` | `RUSH`, `makeRushFogTSL`, `rushPhase`: the haze's values, density and march, and how it scatters the beam |
| `shared/film-tsl.ts` | `makeToyFilm`: the Film look. Its values start from `FX_PRESETS.carpark.film` |
| `shared/film.ts` | `filmClock`: the 30 frames a second |
| `shared/film-dev.js` | `filmRows`: the Lens and Film rows |
| `shared/water-tsl.ts`, `shared/water-fx.js` | `makeWaterTSL`, `WATER_FX`: the Barge's water, its waves and values |
| `shared/volnoise-tsl.ts` | `makeVolNoise`: the haze's 3D noise |
| `shared/surfaces.ts` | `makeSurfaces`: `paintedMetal` on the frame, guards and lift arms, `satinSteel` on the rails, chains, shafts, pallets and door, `paintedConcrete` on the floor, walls, roof and street |
<!-- /gen:shared -->

Three.js addons: `RoomEnvironment`, the room that the cars and the steel mirror.

## Files

<!-- gen:files -->
| File | Lines | Role |
|---|---|---|
| `index.html` | 67 | The page |
| `src/main.ts` | 13 | The start: loads the picked garage |
| `src/pick.ts` | 30 | Which garage: the address, the stored pick, and the swap |
| `src/site.ts` | 93 | What a garage gives to the kit: numbers, light and parts |
| `src/boot.ts` | 64 | Boot of the picked garage |
| `src/setup.ts` | 46 | Stage, canvas, renderer, intro |
| `src/gpu.ts` | 9 | three.js's WebGPU and TSL names, untyped |
| `src/state.ts` | 9 | Frame loop state |
| `src/loop.ts` | 110 | Frame loop and draw |
| `src/film.ts` | 49 | Film: on or off, its beat, its last frames, the Look setting |
| `src/picture.ts` | 58 | The picture: scene, haze, tone map, Film |
| `src/view.ts` | 103 | Camera, its turn and zoom, and canvas size |
| `src/ride.ts` | 104 | The camera that goes with a car: beside it, or in the driver's seat |
| `src/input.ts` | 130 | Tap, drag, zoom and keys |
| `src/pace.ts` | 15 | How a heavy part speeds up and slows down, and the speed of each load (pure) |
| `src/traffic.ts` | 123 | The ways of robots on a grid, which never cross (pure) |
| `src/rush.ts` | 28 | Rush hour for each garage but the Tower |
| `src/sense.ts` | 4 | The one rule for lamps that sleep and wake (pure) |
| `src/lot.ts` | 58 | Which car stands on which pallet, how fast it moves, how a garage fills, and the next pallet for Slow TV |
| `src/fullness.ts` | 12 | How full a new garage is |
| `src/lane.ts` | 46 | The doors' lanes, straight or with a turntable, each on its own street (pure) |
| `src/street.ts` | 368 | The change of a car: the shutter, the turntable or the straight way, the barrier, and the cars on the street |
| `src/scene/world.ts` | 37 | Scene, camera, key, fill and rim lights |
| `src/scene/light.ts` | 33 | The light levels by hour |
| `src/scene/tone.ts` | 26 | The exposure, and the stage colour that the tone map keeps |
| `src/scene/glow.ts` | 32 | The one light that carries the lamps, the beacon and the headlights |
| `src/scene/dims.ts` | 8 | A bay's size (pure) |
| `src/scene/steel.ts` | 92 | The steel and concrete surfaces, and the part builder |
| `src/scene/cast.ts` | 22 | The cast concrete |
| `src/scene/fade.ts` | 15 | The grain that fades one instance |
| `src/scene/pallets.ts` | 84 | The pallets, instanced |
| `src/scene/lanes.ts` | 105 | The kerbs, the islands, the arrows and the turntables |
| `src/scene/gate.ts` | 50 | The barriers: one over both in lanes, or one a lane |
| `src/scene/heads.ts` | 59 | The headlight beams and the lit lamps of the cars on the street |
| `src/scene/door.ts` | 70 | The doors and their signals |
| `src/scene/beacon.ts` | 83 | The warning beacon and its beam |
| `src/scene/haze.ts` | 151 | The haze: depth, march, blur, and the layer over the frame |
| `src/scene/trees.ts` | 50 | The street trees |
| `src/scene/soil.ts` | 35 | The soil in layers, and the round hole that a cut opens |
| `src/scene/env.ts` | 28 | The room to mirror, dark in a dark box |
| `src/scene/cars.ts` | 284 | The cars, instanced, their types, paints, lamps, tap boxes and lean |
| `src/scene/carkit.js`, `carkit.d.ts` | 9 | The parts of `shared/vehicles/` that this toy uses |
| `src/ui/bar.ts` | 180 | Bar spec |
| `src/tower/index.ts` | 7 | The tower's load order |
| `src/tower/site.ts` | 28 | Its numbers for the kit |
| `src/tower/look.ts` | 31 | Its light for the kit |
| `src/tower/garage.ts` | 74 | Its parts for the kit |
| `src/tower/dims.ts` | 26 | Its sizes (pure) |
| `src/tower/tower.ts` | 248 | The slot grid of one row, its planner and its clock (pure) |
| `src/tower/park.ts` | 17 | The live grids |
| `src/tower/run.ts` | 205 | The four rows at work, and the taps that wait |
| `src/tower/auto.ts` | 31 | Slow TV's random fetches |
| `src/tower/rush.ts` | 58 | Rush hour: which cars leave next, and their way to the doors |
| `src/tower/sensors.ts` | 91 | Which lamps are on: at rest, woken, or with the car (pure) |
| `src/tower/lampmap.ts` | 38 | Where each strip hangs, and how far it is on |
| `src/tower/lamps.ts` | 75 | The strip lamps |
| `src/tower/build.ts` | 52 | The concrete: floor, walls, roof and street |
| `src/tower/frame.ts` | 52 | The steel frame and rails |
| `src/tower/chains.ts` | 91 | The lift chains, guards and drive shafts |
| `src/tower/pallets.ts` | 29 | The lift arms on the pallets |
| `src/tower/cut.ts` | 42 | The cutaway: which boxes fade |
| `src/shaft/index.ts` | 9 | The shafts' load order |
| `src/shaft/site.ts` | 24 | Their numbers for the kit |
| `src/shaft/look.ts` | 29 | Their light for the kit |
| `src/shaft/garage.ts` | 52 | Their parts for the kit |
| `src/shaft/dims.ts` | 22 | Their sizes (pure) |
| `src/shaft/lift.ts` | 86 | The lift's plan and clock (pure) |
| `src/shaft/run.ts` | 149 | The two lifts at work, the taps that wait, and Slow TV |
| `src/shaft/sensors.ts` | 55 | Which lamps are on: at rest, woken, or with the lift (pure) |
| `src/shaft/lampmap.ts` | 42 | Where each tube hangs, and how far it is on |
| `src/shaft/lamps.ts` | 75 | The tubes |
| `src/shaft/ground.ts` | 37 | The soil, the concrete rings, the pavement and the street |
| `src/shaft/racks.ts` | 25 | The steel racks |
| `src/shaft/hoist.ts` | 54 | The platforms, ropes and counterweights |
| `src/shaft/cabins.ts` | 30 | The glass cabins |
| `src/shaft/trees.ts` | 5 | Where their street trees stand |
| `src/silo/index.ts` | 7 | The silo's load order |
| `src/silo/site.ts` | 23 | Its numbers for the kit |
| `src/silo/look.ts` | 32 | Its light for the kit |
| `src/silo/garage.ts` | 64 | Its parts for the kit |
| `src/silo/dims.ts` | 26 | Its sizes (pure) |
| `src/silo/lift.ts` | 65 | The lift's trips and clock, and which one comes first (pure) |
| `src/silo/run.ts` | 165 | The lift and the two doors at work, the taps that wait, and Slow TV |
| `src/silo/sensors.ts` | 58 | Which lamps are on: at rest, woken, or on a trip (pure) |
| `src/silo/lampmap.ts` | 51 | Where each tube hangs, how far it is on, and the lift's lamp |
| `src/silo/lamps.ts` | 84 | The tubes |
| `src/silo/shell.ts` | 66 | The glass, posts, level edges, roof, door fronts, plaza and streets |
| `src/silo/racks.ts` | 39 | The steel racks |
| `src/silo/mast.ts` | 80 | The mast, the platform and the counterweight |
| `src/screw/index.ts` | 7 | The screw's load order |
| `src/screw/site.ts` | 24 | Its numbers for the kit |
| `src/screw/look.ts` | 32 | Its light for the kit |
| `src/screw/garage.ts` | 56 | Its parts for the kit |
| `src/screw/dims.ts` | 26 | Its sizes (pure) |
| `src/screw/turn.ts` | 29 | The tower's turns and clock, and which stop comes first (pure) |
| `src/screw/run.ts` | 121 | The tower and the two doors at work, the taps that wait, and Slow TV |
| `src/screw/sensors.ts` | 53 | Which lamps are on: at rest, woken, or at work (pure) |
| `src/screw/lampmap.ts` | 67 | Where each tube is, and how far it is on |
| `src/screw/lamps.ts` | 90 | The tubes |
| `src/screw/spiral.ts` | 31 | A band that follows the thread |
| `src/screw/tower.ts` | 68 | The part that turns: ramps, core, rails and hub |
| `src/screw/ground.ts` | 72 | The soil, the pit, the thread, the nut, the plaza and the streets |
| `src/barge/index.ts` | 9 | The barge's load order |
| `src/barge/site.ts` | 24 | Its numbers for the kit |
| `src/barge/look.ts` | 31 | Its light for the kit |
| `src/barge/garage.ts` | 84 | Its parts for the kit |
| `src/barge/dims.ts` | 27 | Its sizes (pure) |
| `src/barge/balance.ts` | 49 | The moments, the tanks and the tilt (pure) |
| `src/barge/crane.ts` | 58 | The cranes' slots, moves and paces (pure) |
| `src/barge/run.ts` | 265 | The cranes, the doors and the hull at work, the taps that wait, and Slow TV |
| `src/barge/sensors.ts` | 52 | Which lamps are on: at rest, woken, or at work (pure) |
| `src/barge/lampmap.ts` | 46 | Where each tube is, and how far it is on |
| `src/barge/lamps.ts` | 78 | The tubes |
| `src/barge/hull.ts` | 33 | The part that tilts |
| `src/barge/shell.ts` | 103 | The hull: plates, tanks, pump room and roof |
| `src/barge/racks.ts` | 28 | The steel racks |
| `src/barge/cranes.ts` | 59 | The two cranes |
| `src/barge/water.ts` | 69 | The water and the face of the cut |
| `src/barge/harbour.ts` | 97 | The quays, bed, streets, fenders, ramps and ropes |
| `src/paternoster/index.ts` | 6 | The Paternoster's load order |
| `src/paternoster/site.ts` | 27 | Its numbers for the kit |
| `src/paternoster/look.ts` | 29 | Its light for the kit |
| `src/paternoster/garage.ts` | 56 | Its parts for the kit |
| `src/paternoster/dims.ts` | 29 | Its sizes (pure) |
| `src/paternoster/loop.ts` | 41 | The shape and the clock of one loop (pure) |
| `src/paternoster/run.ts` | 116 | The four loops and their doors at work, the taps that wait, and Slow TV |
| `src/paternoster/sensors.ts` | 51 | Which lamps are on: at rest, woken, or at work (pure) |
| `src/paternoster/lampmap.ts` | 43 | Which two cabins are nearest, and the light level |
| `src/paternoster/lamps.ts` | 61 | The tubes |
| `src/paternoster/cabins.ts` | 68 | The cages and the arms |
| `src/paternoster/chains.ts` | 57 | The chains and the wheels |
| `src/paternoster/frame.ts` | 104 | The frame, rails, motors, portals and ground |
| `src/carousel/index.ts` | 7 | The Carousel's load order |
| `src/carousel/site.ts` | 23 | Its numbers for the kit |
| `src/carousel/look.ts` | 29 | Its light for the kit |
| `src/carousel/garage.ts` | 68 | Its parts for the kit |
| `src/carousel/dims.ts` | 29 | Its sizes (pure) |
| `src/carousel/rings.ts` | 51 | The rings that line up, and their times (pure) |
| `src/carousel/run.ts` | 173 | The rings, the lift and the bridge at work, the taps that wait, and Slow TV |
| `src/carousel/sensors.ts` | 55 | Which lamps are on: at rest, woken, or at work (pure) |
| `src/carousel/lampmap.ts` | 50 | Which two lamps are nearest, and the light level |
| `src/carousel/lamps.ts` | 79 | The lamp arcs and the lift's tube |
| `src/carousel/shapes.ts` | 22 | Round parts and the two extra steels |
| `src/carousel/rounds.ts` | 39 | The nine rings that turn |
| `src/carousel/lift.ts` | 47 | The disc, its hoop and its ram |
| `src/carousel/frame.ts` | 48 | The columns, beams, tracks, lamp arms and motors |
| `src/carousel/ground.ts` | 69 | The soil, the pit, the bridge, the plaza and the rails |
| `src/library/index.ts` | 8 | Under the library's load order |
| `src/library/site.ts` | 25 | Its numbers for the kit |
| `src/library/look.ts` | 29 | Its light for the kit |
| `src/library/garage.ts` | 73 | Its parts for the kit |
| `src/library/dims.ts` | 54 | Its sizes and the kind of each cell (pure) |
| `src/library/traffic.ts` | 9 | The pace of its robots (pure) |
| `src/library/run.ts` | 255 | The robots and the lifts at work, the taps that wait, and Slow TV |
| `src/library/sensors.ts` | 47 | Which lamps are on: at rest, woken, or at work (pure) |
| `src/library/lampmap.ts` | 62 | Which tubes are nearest, and the light level |
| `src/library/lamps.ts` | 89 | The tubes of the hall, of the lifts and of the library |
| `src/library/robots.ts` | 39 | The eight robots, and the two extra steels |
| `src/library/lifts.ts` | 34 | The three decks and their rails |
| `src/library/hall.ts` | 75 | The soil in steps, the floors, the columns, the stands and the paint |
| `src/library/plaza.ts` | 63 | The deck, the light wells, the door portals, the rails and the trees |
| `src/library/house.ts` | 78 | The library: glass, shelves, books and tables |
| `src/field/index.ts` | 8 | The field's load order |
| `src/field/site.ts` | 24 | Its numbers for the kit |
| `src/field/look.ts` | 29 | Its light for the kit |
| `src/field/garage.ts` | 68 | Its parts for the kit |
| `src/field/dims.ts` | 51 | Its grid, its holders and its sizes (pure) |
| `src/field/yard.ts` | 35 | The puzzle: the cars in front, and the ends of a row (pure) |
| `src/field/traffic.ts` | 7 | The pace of its robots (pure) |
| `src/field/run.ts` | 327 | The robots and the cabins at work, the taps that wait, and Slow TV |
| `src/field/sensors.ts` | 53 | Which lamps are on: at rest, woken, or at work (pure) |
| `src/field/lampmap.ts` | 51 | Which four lamps are nearest, and the light level |
| `src/field/lamps.ts` | 92 | The wires, the masts, the shades and the cabin tubes |
| `src/field/robots.ts` | 50 | The twelve robots, in pairs, and their bars |
| `src/field/ground.ts` | 58 | The asphalt, the paint, the chargers, the fence and the trees |
| `src/field/cabins.ts` | 34 | The six cabins |
| `src/field/tower.ts` | 49 | The taxiway and the control tower |
| `src/stacker/index.ts` | 7 | The Autostacker's load order |
| `src/stacker/site.ts` | 25 | Its numbers for the kit |
| `src/stacker/look.ts` | 25 | Its light for the kit |
| `src/stacker/garage.ts` | 89 | Its parts for the kit |
| `src/stacker/dims.ts` | 35 | Its floors, its holders and its sizes (pure) |
| `src/stacker/belts.ts` | 33 | One run on the belts, the jam, and the furthest free belt (pure) |
| `src/stacker/run.ts` | 297 | The trips, the lifts and the line of belts at work, the taps that wait, and Slow TV |
| `src/stacker/sensors.ts` | 43 | Which lamps are on: at rest, woken, or at work (pure) |
| `src/stacker/lampmap.ts` | 42 | Which tube is nearest, and the light level |
| `src/stacker/lamps.ts` | 81 | The tubes, and the red lamps of the jams |
| `src/stacker/strips.ts` | 67 | The belts that roll under the tyres |
| `src/stacker/lifts.ts` | 37 | The four decks, their rails and their cables |
| `src/stacker/house.ts` | 79 | The floors, walls, columns, machine rooms and glass |
| `src/stacker/relays.ts` | 44 | The relay cabinets, the workshop and the shop |
| `src/stacker/ground.ts` | 45 | The plot, the petrol pumps and the trees |
| `src/pencil/index.ts` | 6 | The Pencil towers' load order |
| `src/pencil/site.ts` | 27 | Their numbers for the kit |
| `src/pencil/look.ts` | 29 | Their light for the kit |
| `src/pencil/garage.ts` | 52 | Their parts for the kit |
| `src/pencil/dims.ts` | 25 | Their floors, pallets and sizes (pure) |
| `src/pencil/lift.ts` | 74 | The steps of a trip, and the trip that does two jobs (pure) |
| `src/pencil/run.ts` | 148 | The three towers at work, the taps that wait, and Slow TV |
| `src/pencil/sensors.ts` | 48 | Which lamps are on: at rest, woken, or at work (pure) |
| `src/pencil/lampmap.ts` | 36 | Which two lamps are nearest, and the light level |
| `src/pencil/lamps.ts` | 68 | The tubes of the places and of the lifts |
| `src/pencil/towers.ts` | 95 | The frames, panels, portals, lifts and counterweights |
| `src/pencil/houses.ts` | 98 | The four houses, the drinks machine, the poles with wires, and the ground |
| `src/sky/index.ts` | 8 | The Sky garage's load order |
| `src/sky/site.ts` | 26 | Its numbers for the kit |
| `src/sky/look.ts` | 26 | Its light for the kit |
| `src/sky/garage.ts` | 72 | Its parts for the kit |
| `src/sky/dims.ts` | 20 | Its floors, rooms and sizes (pure) |
| `src/sky/lift.ts` | 45 | The steps of a trip, and the turn of the deck (pure) |
| `src/sky/people.ts` | 86 | The owners' ways, and their own two lifts (pure) |
| `src/sky/run.ts` | 158 | Both sides at work, the race, the taps that wait, and Slow TV |
| `src/sky/sensors.ts` | 49 | Which lamps are on: at rest, woken, at work, or at home (pure) |
| `src/sky/lampmap.ts` | 41 | Which lamps are near, and the light level |
| `src/sky/lamps.ts` | 79 | The lamps of the rooms, the lifts and the lobby |
| `src/sky/tower.ts` | 149 | The slabs, glass, shafts, core, decks and cabins |
| `src/sky/flats.ts` | 41 | The furniture of the living rooms |
| `src/sky/figures.ts` | 42 | The owners as small figures that walk |
| `src/sky/ground.ts` | 27 | The plaza, the hedges and the trees |
<!-- /gen:files -->

## Render pipeline

| Pass | Target | Shader or material | Does |
|---|---|---|---|
| Depth | Half size, 32-bit depth | `MeshBasicNodeMaterial` with no colour | Gives the haze its far end |
| Haze | Half size, half float | `makeRushFogTSL` in a `NodeMaterial` | Marches 14 steps through the tower, each shaft, the silo, the screw, the barge, the paternoster, the carousel, the library's hall, the field, the Autostacker, the Pencil towers or the shafts of the Sky garage, and through the street while the beacon is on |
| Blur | Half size, half float | `NodeMaterial` | A 4 x 4 blur that respects depth hides the step jitter |
| Scene | Full size, half float, 4 samples | `MeshStandardNodeMaterial`; `MeshPhysicalNodeMaterial` for paint | The garage with one shadowed key light, 320 strip lamps, 60 shaft lamps, 178 silo lamps, 128 screw lamps, 57 barge lamps, 104 paternoster lamps, 108 carousel lamps, 297 library lamps, 72 field lamps, 108 Autostacker lamps, 71 Pencil lamps or 46 Sky lamps, and the beacon; the cars also mirror a room |
| Picture | Screen, or Film's target | `RenderPipeline` | Lays the haze over the scene, then the ACES tone map |
| Film | Screen | `shared/film-tsl.ts` | Only in the intro and in the Film look: blurs a camera turn, blends the last frame in, then adds grain, colour split and halation |

The lamps are not 320 lights. `glow.ts` adds one light of its own type to the renderer, and each part of the toy gives it a source. `tower/lamps.ts`: each pixel takes the two strips nearest to it on its own floor and row, each at its own level. The levels of two rows mix on their border. `shaft/lamps.ts`: each pixel takes the two lamps of its own level and the two of the next one, which fade out by the middle of the level. `silo/lamps.ts`: the same with its own bay and the nearest one beside it, plus the lamp on the lift. `screw/lamps.ts`: each pixel takes the two nearest lamps on the ramp under it and on the next one, plus the two ring lamps. `barge/lamps.ts`: each pixel takes the four nearest tubes, two bays by two levels, plus the tank lamp. `paternoster/lamps.ts`: the CPU sends the place of each cabin, and each pixel takes the lamps of the two cabins nearest to it on its loop. `carousel/lamps.ts`: each pixel takes the nearest point of the arc over its own ring and of the one over the next ring, plus the lamp on the lift. `library/lamps.ts`: each pixel takes the tube of its own row and the one of the next row, and in the library the nearest reading tube. `field/lamps.ts`: each pixel takes the four lamps round it, and each one fades out before the next takes its place. `stacker/lamps.ts`: each pixel takes the nearest tube of its own floor. `pencil/lamps.ts`: each pixel takes the lamp of its own place and the one on the lift. `sky/lamps.ts`: each pixel takes the lamps of the car's room and of the living room on its floor, plus the one on the lift. In a dark box the mirrored room goes dark too. `beacon.ts`: a tall, narrow beam that the garage's `outside` stops, at the tower's wall or the pavement. `heads.ts`: two dipped beams for each car on the street.
The scene draws with its light squeezed under 1, so that a bright lamp keeps a smooth edge. The picture pass opens it up again, lays the blurred haze over it and maps the tones.
`warm()` builds the scene's shaders before the first frame, with the same target and context as a frame. A `pass()` node cannot do that in three.js 0.186.1: the first frame then builds every shader again, and the page stands still for 3 to 5 s. In a hidden pane the first frame now comes after 5 s in place of 9 s.
`tower/cut.ts` gives each box a level from 0 to 1. An instance attribute carries it to the cars and pallets, whose pixels drop out in a fine grain. A box at 1 leaves the draw, so it also leaves the shadows and the haze's depth.
Film gets the camera and the haze's depth picture, so a turn of the tower blurs each surface by its own distance. A car that moves alone does not blur. The toy names no light, so lens dirt and flares that need a named light do not show.
The rig of `shared/vehicles/rig-tsl.ts` turns the wheels and leans the body in the vertex shader. Each instance has four attributes: `place` (x, y, z, turn), `ride` (the distance rolled, then the body's height, pitch and roll), `tint` (the paint, then the cutaway level) and `lamp` (the lamps' level, the stop lamps, the left indicator, the right one). WebGPU takes eight vertex buffers. A lit part with its own colours would need nine, so its `hub` and `axle` share one interleaved buffer. The shadow pass reads them too.
`street.ts` and each garage's `run.ts` list each move as it begins, with the car's place over time. In Baked, `cars.ts` runs the springs over that move once, at 60 steps a second, and keeps the track; new times or springs bake again. Tracks that overlap add up. In Physics, it feels the push from each car's change of place in every frame.

### Uniforms

`light.ts` holds two colours, for the lamps and for the bounce, and `share`, how much of the indoor light the lamps give at this hour. Each garage's `lampmap.ts` holds `ON`, the level of each lamp. `beacon.ts` and `heads.ts` each hold a place, a direction and a colour for a beam; black is off. `haze.ts` reads the same nodes, with the camera matrices, the depth picture and the shared fog's own values.

## Sound

None.

## Quality and performance

| | |
|---|---|
| Pixel ratio | `detail` from `shared/detail.js`, at the shell's caps |
| Slow-frame step | Three rungs: pixel ratio 1; haze at a third of the size; shadows every third frame while the garage moves |
| Idle | Slow TV runs the loop until it sleeps. The Barge's water moves only while the loop runs. Else the loop stops when no pallet, no car, no body on its springs and no camera moves, the beacon is out and the lamps are steady. A timer wakes it when a woken lamp goes off. Film draws three more frames to clear its trail, then its grain stands still |
| Reduced motion | Each move shows at its end, with no travel; a robot steps from cell to cell; the lamps still fade; the bodies do not lean; a drag turns with no ease and no throw; the beacon's beam and the haze stand still; Film does not draw |
| Start-up | Shell default. A build error or a failed module shows the fail line |
| Lost GPU | The page loads again, because the baked surfaces and the haze noise are gone. A second loss within a minute shows the fail line |
| Measured | The Tower with eight car types, 2026-12-24, visible pane: 590 draw calls a frame, 58 frames a second, 4.5 ms of script a frame; with the three older types 315 draw calls, 58 frames a second and 3.2 ms. Before that: 292 cars in a shuffle of the older two-door tower, 1814 x 1820 px, in-app pane on a shared computer, 2026-12-23: 186 draw calls and 3.3 million triangles a frame (7.3 million with fine cars only). The free loop runs at 8.5 ms a frame (median) and 33 ms at p95; the pane was hidden for a part of that run, so measure again. On WebGPU, 2528 x 1568 px in a pane tab, the same fetch takes 9 ms a frame (median) and 18 ms at p90; the WebGL build before it took 17 and 33 ms. A plan takes 15 to 70 ms. In a full tower a car reaches its way out in 34 s (median) and 150 s at most, and the empty pallet is back in 33 s. The four rows pass about 230 cars an hour; the older two doors with turntables passed 78 to 80. Sixteen cars of a rush hour take 210 to 280 s; eight took 220 s before. With empty lifts at twice the speed, the two shafts pass 88 cars an hour (82 before), the silo's one lift 51 (45 before), and the barge 76 (70 before). Both lifts at work, Lively, 2528 px wide in a pane tab: 60 frames a second, 26 ms at worst in 4 s The silo with its lift at work, 2528 px wide, Lively: about 8.5 ms a frame (median), 17 to 19 ms at p95, after the first 10 seconds of a load. The Screw at work, 2528 px wide, Lively, on a shared computer, 2026-12-24: 32 ms a frame (median), until the sharpness steps down; the Silo in the same hour took 16.7 ms. Measure again on a quiet computer. |

## State and storage

| Key | Holds |
|---|---|
| `stimming.carpark.model` | Garage: `tower`, `shaft`, `silo`, `screw`, `barge`, `paternoster`, `carousel`, `library`, `field`, `stacker`, `pencil` or `sky`. `?model=` wins over it |
| `stimming.carpark.swap` (session) | The next load skips the intro |
| `stimming.carpark.still` (session) | A small picture of the old garage. The next load takes it out and shows it until the new garage stands there |
| `stimming.carpark.lean` | Suspension: `baked` or `live` |
| `stimming.nudge.carpark.slowtv` | The Slow TV line has shown |
| `stimming.carpark.look` | Look: `lively` or `film` |
| `stimming.carpark.*` | Dev row values. `applyStored` in `src/ui/bar.ts` gives them to the toy at boot |

## Attributions

| Source | Kind | Licence | Credit shows |
|---|---|---|---|
| three.js | Library | MIT | `CREDITS.md` |

## Tests and QA

`tests/carpark-tower.test.mjs`: every pallet reaches the exit with legal moves, a straight way is one move at one speed in most plans, plans are fast, runs stay short, timed moves of one pallet or two never share a slot, a pallet runs at the speed of its load, and each row has a straight lane out on the left and in on the right.
`tests/carpark-lanes.test.mjs`: the lanes at a turntable run on without a jump, and two doors mirror each other.
`tests/carpark-run.test.mjs`: four cars leave and four come in at one time, one car uses one row, two taps wait in a busy row, cars on the street and pallets keep apart, no car is lost, and Slow TV keeps the garage at work and then lets it stop.
`tests/carpark-fullness.mjs`, in the run test of each garage: it starts empty, half full or full, a car can come in or leave on its own, Slow TV works at every fullness with no car lost, and in a rush hour a line comes to each way in and goes.
`tests/carpark-review.test.mjs`: the faults of the review of 2026-12-24 stay fixed. It starts one process for each garage, and one more with reduced motion for the Tower, Under the library and the Robot valet field.
`tests/carpark-rush.test.mjs`: a line comes to each way in and the tower empties it, a rush fills an empty tower, every car is in one place, the cars keep apart, and taps or new rushes at any time never stop the tower.
`tests/carpark-sensors.test.mjs`: a few lamps are on at rest, a touch and a turn wake the near ones, they go off bay by bay, and a run lights only the car and the boxes just behind it.
`tests/carpark-shaft.test.mjs`: the lift can bring every car and put it away with the way free each time, 500 cars in a row leave no lost hole, moves start and end at rest, no two pallets touch, each lift has its own two waiting taps, the lift and its pallets move at the speed of their load, Slow TV works both lifts, and the light goes with the lift.
`tests/carpark-silo.test.mjs`: the lift turns the short way, rises and turns at the same time, moves at the speed of its load, the nearest trip comes first, each door has its own street, no two pallets share a cell, two taps go to two doors, Slow TV works for an hour, and a trip lights only its own cell.
`tests/carpark-screw.test.mjs`: each cell stays on its spiral line, a pallet stops level with its own door, two cars across the tower leave at one stop, the shortest turn comes first, the doors are shut while the tower turns, Slow TV works for an hour, and work lights only its own cells.
`tests/carpark-paternoster.test.mjs`: no cabin touches another one, the loop is one smooth line, a loop takes the short way round, four loops serve four cars at one time, the heaviest load sets the speed, both doors are shut while a loop turns, Slow TV works for an hour, and work lights only the asked cabins.
`tests/carpark-carousel.test.mjs`: each pallet has its own cell, the car and the gaps come into one line, no line forms at a column, no pallet touches another one, two levels work at one time, the lift stands still while a car changes, Slow TV works for an hour, and work lights only the arcs over the asked cars.
`tests/carpark-library.test.mjs`: a way goes round a robot that rests, or waits; no two robots and no two pallets touch in 75 minutes of random work; no robot stands over an open lift hole; three lifts and eight robots work at one time; Slow TV works at every fullness; and work lights only the asked cells.
`tests/carpark-field.test.mjs`: the cars in front move first, a new car does not stand in front of an earlier flight, no two robots and no two cars touch in 80 minutes of random work, the field never stands still or stops for good, all robots work at one time, Slow TV works at every fullness, and work lights only the lamps over the cars that move.
`tests/carpark-stacker.test.mjs`: a car goes out and the next one comes in, a jammed car waits for a tap or frees itself, no two cars touch in 100 minutes of random work with many jams, a car crosses a shaft only on its lift, four lifts work at one time, the garage never stops for good, Slow TV works at every fullness, and work lights only the lamps over the cars that move.
`tests/carpark-pencil.test.mjs`: one trip that does two jobs is shorter than two trips, no two pallets touch, both doors are shut while the lift is up, three lifts work at one time, random work ends with every pallet in a place, Slow TV works at every fullness, and work lights only the lamps of the asked cars.
`tests/carpark-sky.test.mjs`: the car leaves only when its owner is there, a home has its owner when its car is in, a pallet goes into a room only level with it and turned to it, both sides work at one time, random work ends well, Slow TV works at every fullness, and work lights only the rooms of the asked cars.
`tests/carsprings.test.mjs`: the springs settle, stay inside their stops, act the same at any frame rate, and a baked move plays the same lean as the live springs.

## Known issues

- In a full row a pallet sometimes has to stop on a straight way, until a gap comes past it: about 1 plan in 8.
- Two lifts at once in one bay share its chains: about 1 lift in 100. The chains then run at the sum of both.
- The lift arms pass through the rails and the front beam as a pallet crosses a floor line.
- The lamps, the beacon and the headlights cast no shadows, so a car does not shade the wall behind it.
- The street behind the shafts turns the parked cars' tails to the camera.
- No favicon yet: `tools/favicons.mjs` launches a browser, so Tom runs it.

## Legacy build

None. Classic builds are gone (Tom, 2026-11-30).

## History

| | |
|---|---|
| Epic | `stimming-p0bu` |
| Plans | `docs/plans/carpark.md`, `docs/plans/carpark-models.md` |
| Version | 1.5 |
